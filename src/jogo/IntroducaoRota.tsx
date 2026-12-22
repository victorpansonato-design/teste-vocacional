/**
 * Introdução do jogo: a transição narrada entre o "Bora" da conversa e o seletor de personagem.
 * Visual mínimo, fiel ao início: fundo grafite, o orbe real do guia grande no centro, um balão da
 * conversa (mesmos `Balao` e `TextoDigitando`) e o botão marinho no rodapé, que só aparece depois
 * que a fala terminou de verdade (voz e digitação; não há pulo por toque).
 *
 * Voz: a fala inteira é gravada na voz do guia (`guia.introducao` em src/jogo/abertura/falas.ts,
 * gerada por scripts/gerar-audios-jogo.mjs) e a legenda anda pelo instante de cada letra.
 * Reserva, se essa gravação não puder tocar (áudio travado sem toque prévio, rede lenta, arquivo
 * faltando): a fala sai em texto na cadência da conversa e só a frase final usa a voz gravada do
 * guia (2ª frase de `abertura.proposta.1`, recortada no silêncio antes do "E"); sem isso, digitada.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useIsPresent, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Orbe, type EstadoOrbe } from '@/components/orbe/Orbe'
import { Balao, Mensagem, TextoDigitando } from '@/components/ui/mensagem'
import { GUIAS, type GuiaId } from '@/conversa/roteiro'
import { audio, audioSuportado } from '@/voz/audio'
import { ditosAte, prepararFala, type FalaPronta } from './abertura/falasGravadas'
import './introducao-rota.css'

type Props = {
  guia: GuiaId
  aoAvancar: () => void
  aoSair: () => void
  /** Onde estava o orbe na tela anterior: o orbe nasce ali e desliza até o centro. */
  origem?: DOMRect | null
  /** Voltando do seletor: abre com a fala inteira, sem narrar de novo, e o botão já visível. */
  voltar?: boolean
  rotulo?: string
  /** O botão já nasce visível: no evento, quem quiser não espera a fala. */
  livre?: boolean
}

/** Fala aprovada da introdução (a mesma do balão da Rota): sai em texto. */
const FALA = 'Ao longo da rota, vão aparecer situações e caminhos. Toque no que você teria vontade de experimentar.'
/** Linha final, dita com a voz gravada do guia (trecho de um clipe do roteiro). */
const LINHA_VOZ = 'E aqui não tem resposta certa nem errada.'
const CLIPE_FONTE = 'abertura.proposta.1'
/** O balão mostra as duas como uma fala só (a linha falada continua a frase digitada). */
const TEXTO = `${FALA} ${LINHA_VOZ}`

/** Mesma cadência da legenda da conversa (useConversa: atrasoLetra). */
function atrasoLetra(ch: string) {
  if (/[.!?…]/.test(ch)) return 260
  if (/[,;:—]/.test(ch)) return 120
  if (ch === ' ') return 18
  return 24 + Math.random() * 14
}
const nivelDaLetra = (ch: string) => (/[aeiouáéíóúâêôãõ]/i.test(ch) ? 0.75 : /\s/.test(ch) ? 0.05 : 0.4)

/** Espera o orbe chegar/nascer antes da primeira letra. */
const RESPIRO_INICIAL = 520
/** Pausa entre a fala em texto e a linha falada (o mesmo "respiro entre frases" da conversa). */
const RESPIRO_ENTRE = 220
/** Se o áudio demorar mais que isso para ficar pronto, a linha final é digitada. */
const ESPERA_AUDIO = 1500
/**
 * Folga sobre a duração do trecho: se o som não terminar nesse prazo (áudio preso pelo sistema),
 * a fala é concluída de fato (som parado, texto inteiro) — só então o botão aparece.
 */
const FOLGA_AUDIO = 2500

/** Espaço do nome do guia sob o orbe (14 px de respiro + linha de 22 px, como nas boas-vindas). */
const ESPACO_NOME = 44
/** Orbe grande, como na referência (~81% da largura, máx. 336 px), limitado pela altura do palco. */
const medirOrbe = (w: number, h: number) => Math.round(Math.min(w * 0.81, h - 16 - ESPACO_NOME, 336))

// ───────────── trecho de voz ─────────────

type ItemManifest = { arquivo: string; texto?: string; falado?: string; letras?: number[] }
type Trecho = { url: string; letras: number[]; inicioMs: number }

/** Lê o manifest do guia e confere se o clipe contém exatamente a linha exibida. */
async function localizarTrecho(guia: GuiaId): Promise<Trecho | null> {
  try {
    const r = await fetch(`/audio/${guia}/manifest.json`)
    if (!r.ok) return null
    const item = ((await r.json()) as Record<string, ItemManifest>)[CLIPE_FONTE]
    const texto = item?.texto
    if (!item?.letras || !texto || item.falado !== texto || !texto.endsWith(' ' + LINHA_VOZ)) return null
    const i = texto.length - LINHA_VOZ.length
    if (item.letras.length !== texto.length) return null
    return { url: `/audio/${guia}/${item.arquivo}`, letras: item.letras.slice(i), inicioMs: item.letras[i - 1] }
  } catch {
    return null
  }
}

const recortes = new Map<string, Promise<{ buffer: AudioBuffer; letras: number[] } | null>>()

/**
 * Recorta o clipe no silêncio antes da linha: procura, a partir do espaço entre as frases, o
 * primeiro ponto com voz (> -40 dBFS) e começa 40 ms antes, com 10 ms de fade (sem estalo).
 * Precisa do AudioContext já criado (vindo da conversa, ele já existe).
 */
function recortar(t: Trecho) {
  let p = recortes.get(t.url)
  if (!p) {
    p = audio.carregar(t.url).then((buf) => {
      const ctx = audio.contexto
      if (!buf || !ctx) return null
      const sr = buf.sampleRate
      const d = buf.getChannelData(0)
      const janela = Math.round(sr * 0.01)
      const limite = Math.min(d.length - janela, Math.round(((t.letras[0] + 150) / 1000) * sr))
      let onset = Math.round((t.letras[0] / 1000) * sr)
      for (let k = Math.round((t.inicioMs / 1000) * sr); k < limite; k += janela) {
        let s = 0
        for (let j = k; j < k + janela; j++) s += d[j] * d[j]
        if (20 * Math.log10(Math.sqrt(s / janela) + 1e-9) > -40) { onset = k; break }
      }
      const inicio = Math.max(Math.round((t.inicioMs / 1000) * sr), onset - Math.round(sr * 0.04))
      const tamanho = buf.length - inicio
      if (tamanho < sr * 0.5) return null
      const saida = ctx.createBuffer(buf.numberOfChannels, tamanho, sr)
      const fade = Math.round(sr * 0.01)
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const dados = buf.getChannelData(c).slice(inicio)
        for (let j = 0; j < fade; j++) dados[j] *= j / fade
        saida.copyToChannel(dados, c)
      }
      const desloc = (inicio / sr) * 1000
      return { buffer: saida, letras: t.letras.map((ms) => ms - desloc) }
    }).catch(() => null)
    recortes.set(t.url, p)
    void p.then((r) => { if (!r) recortes.delete(t.url) })
  }
  return p
}

// ───────────── tela ─────────────

export function IntroducaoRota({ guia, origem, aoAvancar, aoSair, voltar = false, rotulo = 'Escolher jogo', livre = false }: Props) {
  const reduzir = useReducedMotion() ?? false
  const presente = useIsPresent()
  const { nome, cor } = GUIAS[guia]

  const [v1, setV1] = useState(() => (voltar ? FALA.length : 0)) // letras visíveis da fala em texto
  const [v2, setV2] = useState(() => (voltar ? LINHA_VOZ.length : 0)) // letras visíveis da linha final
  const [concluida, setConcluida] = useState(voltar) // fala terminada de fato (voz parada, texto inteiro)
  const [estado, setEstado] = useState<EstadoOrbe>('ocioso')
  const [tamanho, setTamanho] = useState(0)
  const palco = useRef<HTMLDivElement>(null)
  const orbe = useRef<HTMLDivElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)

  // tamanho do orbe medido antes da 1ª pintura (sem quadro vazio); só muda se o palco mudar bem
  // (girar, barra do navegador): trocar o tamanho recria o canvas do orbe
  useLayoutEffect(() => {
    const el = palco.current!
    const medir = () => {
      const r = el.getBoundingClientRect()
      const novo = medirOrbe(r.width, r.height)
      setTamanho((t) => (Math.abs(t - novo) > 24 ? novo : t))
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // continuidade de posição: o orbe nasce onde estava na tela anterior e desliza até o centro
  const temOrbe = tamanho > 56
  useLayoutEffect(() => {
    const elemento = orbe.current
    if (!temOrbe || !origem?.width || !elemento || reduzir) return
    const destino = elemento.getBoundingClientRect()
    const escala = origem.width / destino.width
    const x = origem.x + origem.width / 2 - destino.x - destino.width / 2
    const y = origem.y + origem.height / 2 - destino.y - destino.height / 2
    const voo = elemento.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(${escala})` }, { transform: 'none' }],
      { duration: 590, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    )
    return () => voo.cancel()
    // só na chegada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temOrbe])

  // tudo que precisa ser desligado ao avançar, sair, ocultar a aba ou desmontar
  const timer = useRef(0)
  const sessao = useRef(0) // invalida callbacks de uma fala anterior
  const usouAudio = useRef(false)
  const trechoRef = useRef<Promise<Trecho | null> | null>(null)
  const falaRef = useRef<Promise<FalaPronta | null> | null>(null)

  const encerrar = () => {
    sessao.current++
    clearTimeout(timer.current)
    audio.simulado = 0
    if (usouAudio.current) audio.parar()
  }

  /** Conclui a fala na hora: som parado, texto inteiro (aba oculta, ligação, tela bloqueada). */
  const completar = () => {
    encerrar()
    setV1(FALA.length)
    setV2(LINHA_VOZ.length)
    setEstado('ocioso')
    setConcluida(true)
  }

  const esperar = (ms: number, minha: number) =>
    new Promise<boolean>((ok) => { timer.current = window.setTimeout(() => ok(sessao.current === minha), ms) })

  /**
   * Digita um texto letra a letra, com o orbe pulsando nas vogais (fallback da conversa).
   *
   * O avanço segue o RELÓGIO (performance.now), não uma corrente de timers: cada letra tem um
   * horário absoluto desde o início. Um timer só acorda a função; se ela acordar atrasada
   * (WebKit, aparelho lento, quadro pesado do orbe), todas as letras vencidas aparecem de uma vez
   * e o fim chega no horário previsto — o atraso não se acumula letra a letra.
   * Cancelamento: `encerrar()` troca a sessão e limpa o timer (promessa resolve false se acordar).
   * Pausa: com a página oculta o relógio não anda (o tempo oculto é descontado), para não
   * despejar o texto de uma vez na volta. Atraso de página visível NÃO é pausa: é recuperado.
   */
  const digitar = (texto: string, set: (n: number) => void, minha: number) =>
    new Promise<boolean>((ok) => {
      if (sessao.current !== minha) return ok(false)
      if (reduzir) { set(texto.length); return ok(true) }
      const marcas: number[] = [] // horário (ms desde o início) em que cada letra aparece
      let fim = 0
      for (const ch of texto) { marcas.push(fim); fim += atrasoLetra(ch) }
      let inicio = performance.now()
      let ultimo = inicio
      let mostradas = 0
      let pausada = false
      const passo = () => {
        if (sessao.current !== minha) return ok(false)
        const agora = performance.now()
        const oculta = document.hidden
        if (oculta || pausada) inicio += agora - ultimo // tempo oculto não conta
        pausada = oculta
        ultimo = agora
        if (oculta) { timer.current = window.setTimeout(passo, 250); return }
        const decorrido = agora - inicio
        let n = mostradas
        while (n < texto.length && marcas[n] <= decorrido) n++
        if (n !== mostradas) {
          mostradas = n
          set(n)
          setEstado('falando')
          audio.simulado = nivelDaLetra(texto[n - 1])
        }
        if (decorrido >= fim) {
          audio.simulado = 0
          return ok(true)
        }
        const proxima = mostradas < texto.length ? marcas[mostradas] : fim
        timer.current = window.setTimeout(passo, Math.max(0, proxima - decorrido))
      }
      passo()
    })

  /**
   * Toca a linha final com a voz gravada, a legenda andando com o som. Devolve false se não deu
   * para tocar (aí a linha é digitada). Se o som travar, para o áudio e devolve true com a linha
   * inteira na tela: a fala foi concluída.
   */
  const falarLinha = async (minha: number) => {
    // áudio que demora (rede lenta) não segura a tela: depois de ESPERA_AUDIO a linha é digitada
    const pronto = (async () => { const t = await trechoRef.current; return t && recortar(t) })()
    const r = await Promise.race([pronto, new Promise<null>((ok) => setTimeout(() => ok(null), ESPERA_AUDIO))])
    if (sessao.current !== minha || !r) return false
    usouAudio.current = true
    setEstado('falando')
    setV2(0)
    const total = LINHA_VOZ.length
    let travou = false
    const prazo = window.setTimeout(() => { travou = true; audio.parar() }, r.buffer.duration * 1000 + FOLGA_AUDIO)
    const tocou = await audio.tocar(r.buffer, (p, ms) => {
      if (sessao.current !== minha) return
      const n = p >= 1 ? total : Math.round((r.letras.filter((x) => x <= ms).length / r.letras.length) * total)
      setV2(reduzir ? total : n)
    })
    clearTimeout(prazo)
    if (sessao.current !== minha) return false
    if (tocou || travou) setV2(total)
    return tocou || travou
  }

  /**
   * A fala inteira na voz gravada do guia, com a legenda andando junto. Devolve false se não deu
   * para tocar (aí entra a reserva). Se o som travar, para o áudio e conclui com o texto inteiro.
   */
  const falarTudo = async (minha: number) => {
    const f = await Promise.race([falaRef.current ?? Promise.resolve(null), new Promise<null>((ok) => setTimeout(() => ok(null), ESPERA_AUDIO))])
    if (sessao.current !== minha || !f?.url || f.legenda !== TEXTO) return false
    const buf = await Promise.race([audio.carregar(f.url), new Promise<null>((ok) => setTimeout(() => ok(null), ESPERA_AUDIO))])
    if (sessao.current !== minha || !buf) return false
    usouAudio.current = true
    setEstado('falando')
    let travou = false
    const prazo = window.setTimeout(() => { travou = true; audio.parar() }, buf.duration * 1000 + FOLGA_AUDIO)
    const tocou = await audio.tocar(buf, (p, ms) => {
      if (sessao.current !== minha) return
      const n = reduzir || p >= 1 ? TEXTO.length : ditosAte(f.tempos, ms)
      setV1(Math.min(n, FALA.length))
      setV2(n > FALA.length + 1 ? n - FALA.length - 1 : 0)
    })
    clearTimeout(prazo)
    if (sessao.current !== minha) return false
    if (tocou || travou) { setV1(FALA.length); setV2(LINHA_VOZ.length) }
    return tocou || travou
  }

  /** Sequência: respiro → fala gravada inteira (ou: digitada + linha final com voz) → botão. */
  const apresentar = async () => {
    encerrar()
    const minha = sessao.current
    if (!(await esperar(RESPIRO_INICIAL, minha))) return
    // voz só com o áudio já destravado (a pessoa acabou de tocar em "Bora" com o guia falando)
    if (audio.contexto?.state === 'running' && (await falarTudo(minha))) {
      if (sessao.current !== minha) return
      setEstado('ocioso')
      setConcluida(true)
      return
    }
    if (sessao.current !== minha) return
    if (!(await digitar(FALA, setV1, minha))) return
    setEstado('ocioso')
    if (!(await esperar(RESPIRO_ENTRE, minha))) return
    // voz só com o áudio já destravado (a pessoa acabou de tocar em "Bora" com o guia falando)
    const comVoz = audio.contexto?.state === 'running' && (await falarLinha(minha))
    if (sessao.current !== minha) return
    if (!comVoz && !(await digitar(LINHA_VOZ, setV2, minha))) return
    setEstado('ocioso')
    setConcluida(true)
  }

  function avancar() {
    encerrar()
    aoAvancar()
  }

  function sair() {
    encerrar()
    aoSair()
  }

  // entrada: foco no título oculto (leitor de tela), localiza o trecho de voz e começa a fala
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true })
    const p = audioSuportado ? localizarTrecho(guia) : Promise.resolve(null)
    trechoRef.current = p
    falaRef.current = audioSuportado ? prepararFala('guia.introducao', guia) : Promise.resolve(null)
    void falaRef.current.then((f) => { if (f?.url) void (audio.contexto ? audio.carregar(f.url) : audio.preCarregar(f.url)) })
    // com o áudio já criado (vindo da conversa), deixa o recorte pronto; senão só baixa o arquivo
    void p.then((t) => { if (t) void (audio.contexto ? recortar(t) : audio.preCarregar(t.url)) })
    if (!voltar) void apresentar()
    return encerrar
    // só na montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // aba oculta, ligação, tela bloqueada: corta a voz e conclui a fala em texto
  useEffect(() => {
    const aoOcultar = () => { if (document.hidden) completar() }
    document.addEventListener('visibilitychange', aoOcultar)
    return () => document.removeEventListener('visibilitychange', aoOcultar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // tela saindo na transição: só desliga (sem mexer no que está na tela)
  useEffect(() => {
    if (!presente) encerrar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presente])

  const visiveis = v1 >= FALA.length ? FALA.length + (v2 > 0 ? 1 + v2 : 0) : v1

  return (
    <main
      className="intro-rota"
      data-guia={guia}
      // o balão e a fonte acompanham o tamanho do orbe
      style={tamanho ? ({ '--ir-orbe': `${tamanho}px` } as CSSProperties) : undefined}
    >
      <h1 ref={titulo} tabIndex={-1} className="sr-only">Teste vocacional</h1>

      <header className="ir-cabecalho">
        <button type="button" className="ir-voltar" aria-label="Voltar ao início" onClick={sair}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="ir-palco" ref={palco}>
        {temOrbe && (
          <div className="ir-orbe" ref={orbe} data-orbe-principal data-chegando={!!origem}>
            <Orbe
              estado={estado}
              tamanho={tamanho}
              paleta={cor}
              semEntrada={!!origem}
              continuidade="principal"
              ativo={presente}
              nivelGuia={() => audio.nivelGuia()}
              nivelMic={() => 0}
            />
          </div>
        )}
        {temOrbe && <b className="ir-nome" aria-hidden="true">{nome}</b>}
      </div>

      {/* sem pular por toque: o botão só entra quando a fala terminou inteira */}
      <div className="ir-fala">
        <p className="sr-only">{nome}: {TEXTO}</p>
        <Mensagem autor="guia" aria-hidden="true">
          <Balao className="ir-balao">
            <TextoDigitando texto={TEXTO} visiveis={visiveis} />
          </Balao>
        </Mensagem>
      </div>

      <footer className="ir-rodape">
        <button
          type="button"
          className="ir-acao"
          data-visivel={concluida || livre}
          aria-hidden={!concluida && !livre}
          tabIndex={concluida || livre ? undefined : -1}
          onClick={avancar}
        >
          {rotulo}
          <span className="ir-acao-seta" aria-hidden="true"><ArrowRight size={20} /></span>
        </button>
      </footer>
    </main>
  )
}
