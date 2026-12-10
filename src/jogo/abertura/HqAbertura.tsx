/**
 * Abertura da HQ: do "Começar o jogo" até a primeira decisão, com a Lia.
 *
 *   close (Lia fala) → a câmera recua e revela o prédio → toque na porta → puxador → toque, a porta
 *   range e a câmera atravessa a fresta → escada (Lia fala) → toque, a câmera sobe até a oficina →
 *   Lia fala → inserto do protótipo aceso → o orbe do guia aparece ("fui eu") → desafio e escolha
 *   (fotos reais ou as próprias bancadas) → reação do guia → continua…
 *
 * Princípios:
 *  - A arte é a original, inteira, sem retoque. Só a câmera se move (camera.ts) e as camadas se
 *    fundem; os pontos clicáveis são botões presos à arte (andam junto com a câmera).
 *  - Nada "teleporta": cada troca de plano é um movimento de câmera que entra no próximo quadro
 *    (aproxima até a porta, atravessa a fresta, sobe a escada), como andar no Street View.
 *  - As falas são gravadas (falas.ts). A legenda e a boca da Lia andam pelo instante de cada letra.
 *    Sem áudio (aparelho sem Web Audio, mudo), tudo roda pelo mesmo relógio, em silêncio.
 *  - Um único roteiro assíncrono; trocar de sessão (sair, rever) cancela tudo o que estava agendado.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from 'motion/react'
import { ArrowRight, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { Orbe, type EstadoOrbe } from '@/components/orbe/Orbe'
import { GUIAS, type GuiaId } from '@/conversa/roteiro'
import { audio, audioSuportado } from '@/voz/audio'
import { opcoesAtividade, type Atividade } from '../conteudo'
import arteGerada from './arte.gerada.json'
import { BocaLia, type ArteBoca, type ControleBoca } from './BocaLia'
import { curvas, misturar, transformar, type Camera, type Curva } from './camera'
import { ARTES, CENA, type Alvo, type PlanoId } from './cenas'
import { type ChaveFalaAbertura } from './falas'
import { ditosAte, manifesto, prepararFala } from './falasGravadas'
import { criarSomAbertura } from './somAbertura'
import './hq-abertura.css'

type Props = { guia: GuiaId; mudoInicial: boolean; aoSair: () => void }

const ARTE_BOCA = (arteGerada.boca ?? null) as ArteBoca | null

const ESCOLHAS: { id: Atividade; rotulo: string; foto: string; alt: string; alvo: Alvo; insert: 'prototipo' | 'escuta' }[] = [
  { id: 'prototipo', rotulo: 'Montar e testar', foto: '/jogo/escolhas/montar-testar.webp', alt: 'Mão segurando um ferro de solda sobre uma placa de circuito.', alvo: CENA.oficina.alvoPrototipo, insert: 'prototipo' },
  { id: 'pessoas', rotulo: 'Ouvir quem vai usar', foto: '/jogo/escolhas/ouvir.webp', alt: 'Uma pessoa anota enquanto conversa com outra, sentadas frente a frente.', alvo: CENA.oficina.alvoEscuta, insert: 'escuta' },
]

class Cancelado extends Error {}

// ───────────── componente ─────────────

type FalaNaTela = { quem: 'lia' | 'guia'; texto: string; n: number }

export function HqAbertura({ guia, mudoInicial, aoSair }: Props) {
  const reduzir = useReducedMotion() ?? false
  const { nome: nomeGuia, cor } = GUIAS[guia]
  const [som] = useState(criarSomAbertura)
  const [mudo, setMudo] = useState(mudoInicial)
  const mudoRef = useRef(mudoInicial)

  const [planos, setPlanos] = useState<PlanoId[]>([])
  const [fala, setFala] = useState<FalaNaTela | null>(null)
  const [alvos, setAlvos] = useState<Alvo[]>([])
  const [guiaNaTela, setGuiaNaTela] = useState(false)
  const [estadoOrbe, setEstadoOrbe] = useState<EstadoOrbe>('ocioso')
  const [escolhas, setEscolhas] = useState(false)
  const [escolhida, setEscolhida] = useState<Atividade | null>(null)
  const [faixas, setFaixas] = useState(true)
  const [ledAceso, setLedAceso] = useState(false)
  const [fim, setFim] = useState(false)
  const [rodada, setRodada] = useState(0)

  const palco = useRef<HTMLDivElement>(null)
  const negro = useRef<HTMLDivElement>(null)
  const tela = useRef({ w: 390, h: 844 })
  const camadas = useRef(new Map<PlanoId, HTMLDivElement>())
  const cameras = useRef(new Map<PlanoId, Camera>())
  const montados = useRef(new Map<PlanoId, () => void>())
  const boca = useRef<ControleBoca>({ quadros: [], ms: -1, ativo: false })
  const sessao = useRef(0)
  const aoTocarAlvo = useRef<((a: Alvo) => void) | null>(null)
  const aoEscolher = useRef<((a: Atividade) => void) | null>(null)

  // ── câmera ──
  const aplicar = useCallback((id: PlanoId) => {
    const el = camadas.current.get(id)
    const cam = cameras.current.get(id)
    if (!el || !cam) return
    const { caixa, tx, ty, z } = transformar(cam, ARTES[id], tela.current)
    el.style.width = `${caixa.w}px`
    el.style.height = `${caixa.h}px`
    el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${z.toFixed(4)})`
    el.style.setProperty('--z', z.toFixed(4))
  }, [])

  useLayoutEffect(() => {
    const el = palco.current!
    const medir = () => {
      const r = el.getBoundingClientRect()
      tela.current = { w: r.width, h: r.height }
      for (const id of camadas.current.keys()) aplicar(id)
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [aplicar])

  const registrar = useCallback((id: PlanoId) => (el: HTMLDivElement | null) => {
    if (el) {
      camadas.current.set(id, el)
      aplicar(id)
      montados.current.get(id)?.()
    } else camadas.current.delete(id)
  }, [aplicar])

  useEffect(() => {
    const vivo = sessao.current
    const ctx = {
      vivo: () => sessao.current === vivo,
      checar() { if (sessao.current !== vivo) throw new Cancelado() },
    }

    const esperar = (ms: number) => new Promise<void>((ok, erro) => {
      window.setTimeout(() => (ctx.vivo() ? ok() : erro(new Cancelado())), ms)
    })

    /** Interpola de 0 a 1 em `ms` (rAF), chamando `passo` a cada quadro. `relogio` ignora o movimento reduzido. */
    const tempo = (ms: number, passo: (t: number) => void, relogio = false) => new Promise<void>((ok, erro) => {
      if (ms <= 0 || (reduzir && !relogio)) { passo(1); ok(); return }
      const inicio = performance.now()
      const q = (agora: number) => {
        if (!ctx.vivo()) { erro(new Cancelado()); return }
        const t = Math.min(1, (agora - inicio) / ms)
        passo(t)
        if (t < 1) requestAnimationFrame(q)
        else ok()
      }
      requestAnimationFrame(q)
    })

    const mover = (id: PlanoId, alvo: Camera, ms: number, curva: Curva = 'cinema') => {
      const de = cameras.current.get(id) ?? alvo
      return tempo(ms, (t) => { cameras.current.set(id, misturar(de, alvo, curvas[curva](t))); aplicar(id) })
    }

    const opacidade = (id: PlanoId, para: number, ms: number) => {
      const el = camadas.current.get(id)
      if (!el) return Promise.resolve()
      const de = Number(el.style.opacity || 1)
      return tempo(reduzir ? Math.min(ms, 300) : ms, (t) => { el.style.opacity = String(de + (para - de) * curvas.respiro(t)) })
    }

    const escurecer = (para: number, ms: number) => {
      const el = negro.current
      if (!el) return Promise.resolve()
      const de = Number(getComputedStyle(el).opacity)
      return tempo(ms, (t) => { el.style.opacity = String(de + (para - de) * t) })
    }

    /** Põe um plano na cena (invisível) já enquadrado e com a imagem decodificada. */
    const entrar = async (id: PlanoId, cam: Camera, opac = 0) => {
      cameras.current.set(id, cam)
      const img = new Image()
      img.src = ARTES[id].src
      await img.decode().catch(() => {})
      ctx.checar()
      await new Promise<void>((ok) => {
        montados.current.set(id, ok)
        setPlanos((p) => (p.includes(id) ? p : [...p, id]))
        if (camadas.current.has(id)) ok()
      })
      montados.current.delete(id)
      const el = camadas.current.get(id)!
      el.style.opacity = String(opac)
      aplicar(id)
      ctx.checar()
    }
    const sair = (id: PlanoId) => { setPlanos((p) => p.filter((x) => x !== id)); cameras.current.delete(id) }

    /** Fala gravada; a legenda anda pelo instante de cada letra. */
    const falar = async (chave: ChaveFalaAbertura, quem: 'lia' | 'guia') => {
      const f = await prepararFala(chave, quem === 'lia' ? 'lia' : guia)
      ctx.checar()
      if (!f) return
      setFala({ quem, texto: f.legenda, n: 0 })
      if (quem === 'guia') setEstadoOrbe('falando')
      som.abaixar(true)
      const atualizar = (ms: number) => {
        if (!ctx.vivo()) return
        const n = ditosAte(f.tempos, ms)
        setFala((x) => (x && x.n !== n ? { ...x, n } : x))
      }
      let tocou = false
      if (audioSuportado && !mudoRef.current && audio.contexto?.state === 'running') {
        tocou = await audio.tocar(f.url, (_p, ms) => atualizar(ms))
      }
      if (!tocou) {
        // sem som: mesmo relógio, em silêncio (legenda e boca no ritmo da voz gravada)
        await tempo(f.duracao, (t) => { audio.simulado = t < 1 ? 0.35 + 0.25 * Math.sin(t * 60) : 0; atualizar(t * f.duracao) }, true)
        audio.simulado = 0
      }
      ctx.checar()
      setFala((x) => (x ? { ...x, n: x.texto.length } : x))
      som.abaixar(false)
      if (quem === 'guia') setEstadoOrbe('ocioso')
      await esperar(quem === 'lia' ? 650 : 450)
      setFala(null)
    }

    const tocarAlvo = (lista: Alvo[]) => new Promise<Alvo>((ok) => {
      setAlvos(lista)
      aoTocarAlvo.current = (a) => { aoTocarAlvo.current = null; setAlvos([]); som.tocar('toque'); ok(a) }
    })

    async function roteiro() {
      void som.precarregar()
      // deixa as falas e os quadros prontos para não haver espera no meio da cena
      for (const id of Object.keys(ARTES) as PlanoId[]) { const i = new Image(); i.src = ARTES[id].src }
      for (const v of ['lia', guia]) void manifesto(v).then((m) => { if (m) for (const it of Object.values(m)) void audio.carregar(`/audio/abertura/${v}/${it.arquivo}`) })
      setFaixas(true)
      if (negro.current) negro.current.style.opacity = '1'
      som.iniciar()
      void som.ambiente('exterior')
      som.intensidade(0.15)

      // 1. close: a Lia olha para a gente e desconfia
      await entrar('close', CENA.close.inicio, 1)
      await escurecer(0, 1100)
      void mover('close', CENA.close.fim, 11000, 'linear')
      await esperar(500)
      await falar('lia.close', 'lia')

      // 2. o plano abre: do rosto da Lia para o prédio abandonado
      await entrar('chegada', CENA.chegada.rosto)
      som.tocar('rajada')
      void mover('close', { ...CENA.close.fim, z: 1.32 }, 900, 'entrada')
      void opacidade('chegada', 1, 750)
      await mover('chegada', CENA.chegada.geral, 2800, 'cinema')
      sair('close')
      setFaixas(false)
      await esperar(250)

      // 3. a porta: toque para chegar perto
      await tocarAlvo([CENA.chegada.porta])
      setFaixas(true)
      som.tocar('whoosh')
      const intoPorta = mover('chegada', CENA.chegada.naPorta, 800, 'entrada')
      await esperar(480)
      await entrar('puxador', CENA.puxador.chegada)
      void opacidade('puxador', 1, 300)
      await intoPorta
      sair('chegada')
      await mover('puxador', CENA.puxador.pronto, 700, 'suave')
      setFaixas(false)

      // 4. o puxador: toque para abrir; a porta range e a câmera atravessa a fresta
      await tocarAlvo([CENA.puxador.alca])
      setFaixas(true)
      som.tocar('porta')
      await mover('puxador', CENA.puxador.abrindo, 1150, 'cinema')
      som.tocar('whoosh')
      void som.ambiente('interior', 2.2)
      som.intensidade(0.32)
      const fresta = mover('puxador', CENA.puxador.fresta, 750, 'entrada')
      await esperar(420)
      await entrar('escada', CENA.escada.chegada)
      void opacidade('escada', 1, 380)
      await fresta
      sair('puxador')
      await mover('escada', CENA.escada.geral, 1500, 'suave')

      // 5. a escada: a Lia vê a luz lá em cima
      await falar('lia.escada', 'lia')
      setFaixas(false)
      await tocarAlvo([CENA.escada.porta])
      setFaixas(true)
      som.tocar('passos')
      const subida = mover('escada', CENA.escada.subindo, 1700, 'cinema')
      await esperar(1150)
      await entrar('oficina', CENA.oficina.chegada)
      void opacidade('oficina', 1, 500)
      await subida
      sair('escada')
      void som.zumbido(true)
      som.intensidade(0.5)
      await mover('oficina', CENA.oficina.geral, 1300, 'suave')

      // 6. a oficina: alguém esteve aqui
      void mover('oficina', CENA.oficina.observa, 5200, 'linear')
      await esperar(300)
      await falar('lia.oficina', 'lia')

      // 7. inserto: o protótipo está ligado
      await entrar('prototipo', CENA.prototipo.inicio)
      void opacidade('prototipo', 1, 220)
      void mover('prototipo', CENA.prototipo.fim, 2600, 'linear')
      await esperar(380)
      setLedAceso(true)
      som.tocar('bip')
      await esperar(1700)

      // 8. de volta à oficina: o orbe aparece. Foi o guia quem deixou a porta aberta.
      cameras.current.set('oficina', CENA.oficina.geral)
      aplicar('oficina')
      await opacidade('prototipo', 0, 260)
      sair('prototipo')
      setLedAceso(false)
      som.tocar('revelar')
      som.intensidade(0.75)
      setGuiaNaTela(true)
      await esperar(900)
      await falar('guia.surge', 'guia')
      setFaixas(false)
      await falar('guia.desafio', 'guia')

      // 9. a escolha: nas fotos ou nas próprias bancadas
      setEscolhas(true)
      const escolha = await new Promise<Atividade>((ok) => {
        setAlvos([CENA.oficina.alvoPrototipo, CENA.oficina.alvoEscuta])
        const pronto = (a: Atividade) => { aoEscolher.current = null; aoTocarAlvo.current = null; setAlvos([]); ok(a) }
        aoEscolher.current = pronto
        aoTocarAlvo.current = (a) => pronto(a === CENA.oficina.alvoPrototipo ? 'prototipo' : 'pessoas')
      })
      ctx.checar()
      som.tocar('escolha')
      setEscolhida(escolha)
      await esperar(650)
      setEscolhas(false)
      setFaixas(true)
      const op = ESCOLHAS.find((e) => e.id === escolha)!
      await mover('oficina', escolha === 'prototipo' ? CENA.oficina.bancadaPrototipo : CENA.oficina.bancadaEscuta, 1100, 'cinema')
      await entrar(op.insert, CENA[op.insert].inicio)
      void opacidade(op.insert, 1, 420)
      void mover(op.insert, CENA[op.insert].fim, 6000, 'linear')
      if (op.insert === 'prototipo') { setLedAceso(true); som.tocar('bip') }
      await esperar(500)
      await falar(escolha === 'prototipo' ? 'guia.reacao.prototipo' : 'guia.reacao.pessoas', 'guia')

      // 10. continua…
      await esperar(400)
      som.intensidade(0.2)
      await escurecer(0.82, 1200)
      setFim(true)
    }

    roteiro().catch((e) => { if (!(e instanceof Cancelado)) console.error('[hq]', e) })
    return () => {
      sessao.current++
      audio.parar()
      audio.simulado = 0
    }
    // uma execução por rodada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodada])

  // som: encerra ao sair; aba oculta silencia
  useEffect(() => () => som.encerrar(), [som])
  useEffect(() => {
    const ajustar = () => som.mutar(mudo || document.hidden)
    ajustar()
    document.addEventListener('visibilitychange', ajustar)
    return () => document.removeEventListener('visibilitychange', ajustar)
  }, [som, mudo])

  function alternarSom() {
    mudoRef.current = !mudo
    if (!mudo) audio.parar()
    setMudo(!mudo)
  }

  function rever() {
    setFim(false); setEscolhida(null); setEscolhas(false); setGuiaNaTela(false); setFala(null); setAlvos([]); setLedAceso(false)
    setPlanos([])
    cameras.current.clear()
    setRodada((r) => r + 1)
  }

  const legendaLia = fala?.quem === 'lia' ? fala : null
  const balaoGuia = fala?.quem === 'guia' ? fala : null

  return (
    <main className="hq" data-faixas={faixas} data-reduzir={reduzir}>
      <h1 className="sr-only">Teste vocacional: abertura</h1>
      <div className="hq-palco" ref={palco}>
        {planos.map((id) => (
          <div key={id} className="hq-plano" data-plano={id} ref={registrar(id)}>
            <img src={ARTES[id].src} alt="" width={ARTES[id].w} height={ARTES[id].h} draggable={false} decoding="async" />
            {id === 'close' && ARTE_BOCA && <BocaLia arte={ARTE_BOCA} controle={boca} falar={false} />}
            {id === 'prototipo' && CENA.prototipo.led && (
              <span className="hq-led" data-aceso={ledAceso} style={{ left: `${CENA.prototipo.led.x * 100}%`, top: `${CENA.prototipo.led.y * 100}%` }} />
            )}
            {alvos.filter((a) => a.plano === id).map((a) => (
              <button
                key={a.rotulo}
                type="button"
                className="hq-alvo"
                data-lado={a.x > 0.6 ? 'esquerda' : 'direita'}
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%` }}
                aria-label={a.dica || a.rotulo}
                onClick={() => aoTocarAlvo.current?.(a)}
              >
                <span className="hq-alvo-anel" aria-hidden="true" />
                {/* na escolha, as fotos já dizem o que é cada bancada: aqui só o anel */}
                {a.dica && <span className="hq-alvo-rotulo">{a.rotulo}<ArrowRight size={16} aria-hidden="true" /></span>}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="hq-grao" aria-hidden="true" />
      <div className="hq-vinheta" aria-hidden="true" />
      <div className="hq-faixa hq-faixa-topo" aria-hidden="true" />
      <div className="hq-faixa hq-faixa-base" aria-hidden="true" />
      <div className="hq-negro" ref={negro} aria-hidden="true" />

      {audioSuportado && (
        <button type="button" className="hq-som" aria-label={mudo ? 'Ativar som' : 'Silenciar som'} onClick={alternarSom}>
          {mudo ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
        </button>
      )}

      {/* guia: o orbe volta na oficina, com um balão de HQ */}
      {guiaNaTela && (
        <div className="hq-guia" data-falando={!!balaoGuia}>
          <div className="hq-guia-orbe">
            <Orbe estado={estadoOrbe} tamanho={68} paleta={cor} nivelGuia={() => audio.nivelGuia()} nivelMic={() => 0} />
          </div>
          {balaoGuia && (
            <p className="hq-balao" key={balaoGuia.texto}>
              <span className="sr-only">{nomeGuia}: </span>
              <span>{balaoGuia.texto.slice(0, balaoGuia.n)}</span>
              <span className="hq-invisivel" aria-hidden="true">{balaoGuia.texto.slice(balaoGuia.n)}</span>
            </p>
          )}
        </div>
      )}

      {/* legenda da Lia: caixa de narração de HQ */}
      {legendaLia && (
        <div className="hq-legenda" key={legendaLia.texto}>
          <span className="hq-legenda-nome">Lia</span>
          <p>
            <span>{legendaLia.texto.slice(0, legendaLia.n)}</span>
            <span className="hq-invisivel" aria-hidden="true">{legendaLia.texto.slice(legendaLia.n)}</span>
          </p>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{fala && fala.n >= fala.texto.length ? `${fala.quem === 'lia' ? 'Lia' : nomeGuia}: ${fala.texto}` : ''}</p>

      {alvos.length === 1 && alvos[0].dica && <p className="hq-dica" key={alvos[0].dica}>{alvos[0].dica}</p>}

      {escolhas && (
        <section className="hq-escolhas" aria-label="Por onde você começaria?" data-escolhida={escolhida ?? undefined}>
          {ESCOLHAS.map((e, i) => (
            <button
              key={e.id}
              type="button"
              className="hq-escolha"
              data-id={e.id}
              data-estado={escolhida ? (escolhida === e.id ? 'sim' : 'nao') : undefined}
              style={{ '--i': i } as CSSProperties}
              disabled={!!escolhida}
              onClick={() => aoEscolher.current?.(e.id)}
            >
              <span className="hq-escolha-foto"><img src={e.foto} alt={e.alt} draggable={false} /></span>
              <span className="hq-escolha-rotulo">{e.rotulo}</span>
            </button>
          ))}
        </section>
      )}

      {fim && (
        <section className="hq-fim" aria-labelledby="hq-fim-titulo">
          <p className="hq-fim-sobre">{escolhida ? opcoesAtividade[escolhida].titulo : ''}</p>
          <h2 id="hq-fim-titulo">Continua…</h2>
          <div className="hq-fim-acoes">
            <button type="button" className="hq-fim-rever" onClick={rever}><RotateCcw size={18} aria-hidden="true" />Ver de novo</button>
            <button type="button" className="hq-fim-sair" onClick={aoSair}>Voltar ao início</button>
          </div>
        </section>
      )}
    </main>
  )
}
