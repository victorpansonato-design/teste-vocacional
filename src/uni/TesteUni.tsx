/**
 * Teste rápido do Uni por um dia (/uni): a mesma entrada do jogo (nome, guia, personagem), quinze
 * perguntas por imagem e o mesmo resultado (cadastro, Wrapped e cursos). Sem história, em 2 a 4 minutos.
 *
 * A regra das passagens é continuidade: nenhuma tela é trocada por outra. O bloco branco do botão cresce e
 * vira o papel da seleção; o quadro do personagem sai dela e pousa direto no topo das
 * perguntas; cada foto escolhida voa para a tira do topo; no fim, as fotos da tira viram o mural.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react'
import type { GuiaId } from '@/conversa/roteiro'
import { audioSuportado } from '@/voz/audio'
import { NOMES } from '@/jogo/abertura/cenas'
import { criarSomAbertura } from '@/jogo/abertura/somAbertura'
import { carregarArteDaEscolha, EscolhaPersonagem, type PersonagemId } from '@/jogo/EscolhaPersonagem'
import { Desbloqueio } from '@/jogo/final/Desbloqueio'
import { Final } from '@/jogo/final/Final'
import { respostasDemo } from '@/jogo/final/resumo'
import { IntroducaoRota } from '@/jogo/IntroducaoRota'
import type { Respostas } from '@/jogo/teste/diagnostico'
import { decisoesDa } from '@/jogo/teste/edicoes'
import { apagarUni, lerUni, salvarResultado, salvarUni } from '@/progresso/salvo'
import { Mural } from './Mural'
import { Pergunta } from './Pergunta'
import { PERFIS_UNI, PERGUNTAS } from './perguntas'
import { Escrita } from './Escrita'
import { Retrato } from './Retrato'
import { somUni as som } from './som'
import './uni.css'

type Fase = 'intro' | 'elenco' | 'perguntas' | 'mural' | 'cadastro' | 'final'
type Caixa = { left: number; top: number; width: number; height: number }

const FUNDO: Record<Fase, string> = {
  intro: '#202020', elenco: '#f4f2ed', perguntas: '#f4f2ed', mural: '#07162f', cadastro: '#07162f', final: '#07162f',
}
/** O evento é fotografado e filmado para as redes: quem participa autoriza junto com o cadastro. */
const AUTORIZACAO = 'Autorizo o uso da minha imagem e voz em fotos e vídeos gravados durante o evento Uni por um Dia, para divulgação nas redes sociais e nos canais oficiais da UniAnchieta.'
/** Entre confirmar e a foto decolar: o tempo de ver o "certo" aparecer. */
const RESPIRO = 300
/** Dois toques colados são um só: ninguém confirma sem querer. */
const TOQUE_DUPLO = 350

const proximaDe = (r: Respostas) => { const k = PERGUNTAS.findIndex((p) => !r[p.id]?.length); return k < 0 ? PERGUNTAS.length : k }

/** Prévia do resultado sem responder: /uni?final=lia&perfil=saude */
function previa() {
  const q = new URLSearchParams(location.search)
  const p = q.get('final')
  if (p === null) return null
  return { personagem: (p in NOMES ? p : 'lia') as PersonagemId, respostas: respostasDemo(q.get('perfil') ?? 'saude', decisoesDa('uni'), PERFIS_UNI) }
}

/** As fotos entram na próxima pergunta já decodificadas. */
const baixadas = new Map<string, HTMLImageElement>()
function baixar(indice: number) {
  for (const o of PERGUNTAS[indice]?.opcoes ?? []) {
    if (baixadas.has(o.foto)) continue
    const img = new Image()
    img.src = o.foto
    baixadas.set(o.foto, img)
    void img.decode().catch(() => baixadas.delete(o.foto))
  }
}

type Props = { guia: GuiaId; origem?: DOMRect | null; aoSair: () => void }

export default function TesteUni({ guia, origem, aoSair }: Props) {
  const [inicio] = useState(() => {
    const demo = previa()
    if (demo) return { ...demo, fase: 'final' as Fase, i: PERGUNTAS.length }
    const salvo = lerUni()
    if (!salvo) return { personagem: null, respostas: {} as Respostas, fase: 'intro' as Fase, i: 0 }
    const i = proximaDe(salvo.respostas)
    return { personagem: salvo.personagem as PersonagemId, respostas: salvo.respostas, i, fase: (i < PERGUNTAS.length ? 'perguntas' : 'cadastro') as Fase }
  })
  const [fase, setFase] = useState<Fase>(inicio.fase)
  const [personagem, setPersonagem] = useState<PersonagemId | null>(inicio.personagem)
  const [confirmado, setConfirmado] = useState(false)
  const [respostas, setRespostas] = useState<Respostas>(inicio.respostas)
  const [passo, setPasso] = useState<{ i: number; sentido: 1 | -1 }>({ i: inicio.i, sentido: 1 })
  const [travada, setTravada] = useState(false)
  const [mudo, setMudo] = useState(false)
  const [introViva, setIntroViva] = useState(inicio.fase === 'intro')
  const [introVista, setIntroVista] = useState(false)
  /** De onde o papel da seleção se abre (o bloco branco do botão). */
  const [abertura, setAbertura] = useState<{ x: number; y: number } | null>(null)
  /** O quadro do personagem em trânsito, da seleção até o topo das perguntas. */
  const [voo, setVoo] = useState<Caixa | null>(null)
  const [pouso, setPouso] = useState<Caixa | null>(null)

  const raiz = useRef<HTMLDivElement>(null)
  const [somFinal] = useState(criarSomAbertura)
  const presente = useIsPresent()
  const reduzir = useReducedMotion() ?? false
  const tempos = useRef<number[]>([])
  const depois = (ms: number, fn: () => void) => { tempos.current.push(window.setTimeout(fn, ms)) }
  const { i, sentido } = passo
  const escolheuEm = useRef(0)
  /** Cada passagem é uma tela nova: quem volta antes de a pergunta anterior terminar de sair a vê entrar de novo. */
  const passagens = useRef(0)
  const passagem = useMemo(() => { void passo; return ++passagens.current }, [passo])
  /** O título da seleção é escrito só na primeira vez. */
  const [tituloLido, setTituloLido] = useState(reduzir)

  // ── som e limpeza ──
  useEffect(() => () => { tempos.current.forEach(clearTimeout); som.pararRiser(); som.musica(false); som.mutar(false); somFinal.encerrar() }, [somFinal])
  useEffect(() => { if (!presente) { tempos.current.forEach(clearTimeout); som.musica(false) } }, [presente])
  useEffect(som.preparar, [])
  useEffect(() => {
    const ajustar = () => { som.mutar(mudo || document.hidden); somFinal.mutar(mudo || document.hidden) }
    document.addEventListener('visibilitychange', ajustar)
    ajustar()
    return () => document.removeEventListener('visibilitychange', ajustar)
  }, [somFinal, mudo])

  // ── imagens: sempre duas perguntas à frente ──
  useEffect(() => { if (fase === 'intro') carregarArteDaEscolha() }, [fase])
  useEffect(() => { if (fase !== 'final') { baixar(i); baixar(i + 1); baixar(i + 2) } }, [fase, i])

  // ── introdução → seleção: o bloco branco do botão cresce até virar o papel ──
  const abrirElenco = () => {
    const alvo = document.querySelector('.ir-acao-seta')?.getBoundingClientRect()
    const r = raiz.current!.getBoundingClientRect()
    setAbertura(alvo && !reduzir ? { x: alvo.left + alvo.width / 2 - r.left, y: alvo.top + alvo.height / 2 - r.top } : null)
    som.destravar()
    som.whoosh()
    som.musica(true)
    setIntroVista(true)
    setFase('elenco')
  }
  const voltarIntro = () => {
    if (confirmado) return
    som.tocar('volta')
    som.musica(false)
    setIntroViva(true)
    setFase('intro')
  }

  // ── seleção → perguntas ──
  const escolherPersonagem = (p: PersonagemId) => {
    if (confirmado || p === personagem) return
    som.destravar()
    som.musica(true)
    som.escolher()
    setPersonagem(p)
  }
  const confirmar = () => {
    if (!personagem || confirmado) return
    som.destravar()
    som.confirmar()
    setConfirmado(true)
    const comecar = () => { setPasso({ i: proximaDe(respostas) % PERGUNTAS.length, sentido: 1 }); setTravada(false); som.musica(true); setFase('perguntas') }
    if (reduzir) { depois(300, comecar); return }
    depois(260, () => {
      const q = raiz.current?.querySelector<HTMLElement>('.escolha-hq-quadro[data-selecionado="true"]')
      const pai = raiz.current?.getBoundingClientRect()
      if (!q || !pai) { comecar(); return }
      // a posição como está na tela, já com o leve aumento de quem foi escolhido
      const r = q.getBoundingClientRect()
      const escala = r.width / q.offsetWidth
      setPouso(null)
      setVoo({ left: r.left - pai.left, top: r.top - pai.top, width: q.offsetWidth * escala, height: q.offsetHeight * escala })
      som.whoosh()
      comecar()
    })
  }

  // a vaga do personagem no topo só existe depois que o cabeçalho aparece
  useLayoutEffect(() => {
    if (fase !== 'perguntas' || !voo) return
    const v = raiz.current?.querySelector('.uni-topo .uni-retrato')?.getBoundingClientRect()
    const pai = raiz.current!.getBoundingClientRect()
    if (v) setPouso({ left: v.left - pai.left, top: v.top - pai.top, width: v.width, height: v.height })
    else setVoo(null)
  }, [fase, voo])

  // ── perguntas ──
  const responder = (id: string) => {
    const p = PERGUNTAS[i]
    if (!p || travada || !personagem) return
    som.destravar()
    som.musica(true) // quem recarregou a página no meio só tem som a partir de um toque
    const varias = (p.escolhas ?? 1) > 1
    const antes = respostas[p.id] ?? []
    const novas = !varias ? [id] : antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id].slice(-(p.escolhas ?? 1))
    // o primeiro toque só escolhe: a moldura aparece e dá para trocar à vontade
    if (varias || !antes.includes(id)) {
      escolheuEm.current = performance.now()
      if (novas.length < antes.length) som.tocar('volta')
      else som.escolher()
      navigator.vibrate?.(8)
      setRespostas({ ...respostas, [p.id]: novas })
      return
    }
    // o segundo, na mesma foto, confirma
    if (performance.now() - escolheuEm.current < TOQUE_DUPLO) return
    som.confirmar()
    navigator.vibrate?.(14)
    // só o que já foi confirmado vira progresso salvo
    salvarUni({ personagem, respostas: Object.fromEntries(PERGUNTAS.slice(0, i + 1).map((x) => [x.id, respostas[x.id]])) })
    setTravada(true)
    depois(RESPIRO, () => {
      som.tocar('passa')
      som.tocar('pouso', { atraso: 0.5 })
      setPasso({ i: i + 1, sentido: 1 })
      setTravada(false)
    })
  }
  const terminar = () => {
    if (travada || !personagem || !respostas[PERGUNTAS[i].id]?.length) return
    som.destravar()
    som.confirmar()
    salvarUni({ personagem, respostas })
    setTravada(true)
    setPasso({ i: PERGUNTAS.length, sentido: 1 })
    depois(reduzir ? 200 : 660, () => {
      setFase('mural')
      som.tocar('revelar')
      depois(1150, () => setFase('cadastro')) // sempre: no evento, cada teste é um contato
    })
  }
  const voltarPergunta = () => {
    if (travada || voo) return
    som.tocar('volta')
    if (i > 0) { setPasso({ i: i - 1, sentido: -1 }); return }
    setAbertura(null)
    setConfirmado(false)
    setFase('elenco')
  }

  // ── resultado ──
  const abrirFinal = () => {
    if (!personagem) return
    som.musica(false)
    salvarResultado({ personagem, guia, respostas, edicao: 'uni' })
    apagarUni()
    setFase('final')
  }
  const refazer = () => {
    setRespostas({})
    setPersonagem(null)
    setConfirmado(false)
    setTravada(false)
    setPasso({ i: 0, sentido: 1 })
    setAbertura(null)
    som.musica(true)
    setFase('elenco')
  }
  const alternarSom = useCallback(() => setMudo((m) => !m), [])

  const fotos = useMemo(() => PERGUNTAS.flatMap((p, k) => (respostas[p.id] ?? []).map((id) => ({ foto: p.opcoes.find((o) => o.id === id)!.foto, vaga: k }))), [respostas])

  const area = raiz.current?.getBoundingClientRect()
  const alcance = abertura && area ? Math.hypot(Math.max(abertura.x, area.width - abertura.x), abertura.y) + 20 : 0
  const em = abertura ? `at ${abertura.x}px ${abertura.y}px` : ''
  const vooPara = voo && area && (pouso
    ? { x: pouso.left + pouso.width / 2 - voo.left - voo.width / 2, y: pouso.top + pouso.height / 2 - voo.top - voo.height / 2, scale: pouso.width / voo.width }
    : { x: area.width / 2 - voo.left - voo.width / 2, y: area.height / 2 - voo.top - voo.height / 2, scale: 0.92 })
  const comPerguntas = fase === 'perguntas'
  const noFim = fase === 'mural' || fase === 'cadastro' || fase === 'final'

  return (
    <div className="uni" ref={raiz} data-fase={fase} style={{ backgroundColor: FUNDO[fase] } as CSSProperties}>
      {introViva && (
        <div className="uni-camada-cheia uni-intro" inert={fase !== 'intro'}>
          <IntroducaoRota guia={guia} origem={introVista ? null : origem} aoSair={aoSair} aoAvancar={abrirElenco} voltar={introVista} rotulo="Escolher personagem" livre />
        </div>
      )}

      <AnimatePresence>
        {fase === 'elenco' && (
          <motion.main
            key="elenco"
            className="uni-camada-cheia uni-elenco"
            initial={abertura ? { clipPath: `circle(22px ${em})` } : { opacity: 0 }}
            animate={abertura ? { clipPath: `circle(${alcance}px ${em})` } : { opacity: 1 }}
            exit={!confirmado && abertura ? { clipPath: `circle(0px ${em})` } : { opacity: 0, transition: { duration: 0.3, delay: 0.25 } }}
            transition={{ duration: abertura ? 0.75 : 0.45, ease: [0.6, 0, 0.2, 1] }}
            onAnimationComplete={() => { if (fase === 'elenco') setIntroViva(false) }}
          >
            <div className="uni-papel" />
            <EscolhaPersonagem
              selecionado={personagem}
              confirmado={confirmado}
              mudo={mudo}
              transitando={false}
              aoSelecionar={escolherPersonagem}
              aoConfirmar={confirmar}
              aoVoltar={voltarIntro}
              aoAlternarSom={alternarSom}
              rotulo="Começar o teste"
              rotuloVoltar="Voltar à introdução"
              esperando={!tituloLido}
              titulo={<Escrita texto={'Escolha seu\npersonagem'} pronta={tituloLido} atraso={abertura ? 420 : 200} aoTerminar={() => { setTituloLido(true); som.tocar('fotos') }} />}
            />
          </motion.main>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {comPerguntas && personagem && (
          <motion.main key="perguntas" className="uni-camada-cheia uni-perguntas" exit={{ opacity: 0, transition: { duration: 0.5 } }}>
            <motion.header className="uni-topo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.25 }}>
              <div>
                <button type="button" aria-label={i > 0 ? 'Voltar à pergunta anterior' : 'Voltar à escolha do personagem'} onClick={voltarPergunta}><ArrowLeft size={22} aria-hidden="true" /></button>
                <span className="uni-lugar" data-chegou={!voo || undefined}><Retrato personagem={personagem} /></span>
                <p aria-hidden="true">{NOMES[personagem]}</p>
                {audioSuportado && <button type="button" aria-label={mudo ? 'Ativar som' : 'Silenciar som'} onClick={alternarSom}>{mudo ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}</button>}
              </div>
              <ol className="uni-tira" aria-hidden="true" style={{ '--vagas': PERGUNTAS.length } as CSSProperties}>
                {/* sem vagas vazias: a tira cresce a cada escolha e não mostra quantas faltam */}
                {PERGUNTAS.slice(0, i + 1).map((p, k) => {
                  const foto = k < i ? p.opcoes.find((o) => o.id === respostas[p.id]?.[0])?.foto : undefined
                  return <li key={p.id} data-vaga={k} data-agora={k === i || undefined}>{foto && <img src={foto} alt="" />}</li>
                })}
              </ol>
            </motion.header>
            <div className="uni-palco">
              <AnimatePresence>
                {PERGUNTAS[i] && (
                  <Pergunta
                    key={passagem}
                    pergunta={PERGUNTAS[i]}
                    indice={i}
                    sentido={sentido}
                    atraso={voo && !reduzir ? 0.55 : 0.42}
                    escolhidas={respostas[PERGUNTAS[i].id] ?? []}
                    travada={travada}
                    aoEscolher={responder}
                    aoConfirmar={terminar}
                  />
                )}
              </AnimatePresence>
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      {voo && vooPara && personagem && (
        <motion.div
          className="uni-voo"
          style={{ left: voo.left, top: voo.top, width: voo.width, height: voo.height }}
          initial={{ x: 0, y: 0, scale: 1 }}
          animate={vooPara}
          transition={pouso ? { duration: 0.8, ease: [0.5, 0, 0.15, 1] } : { type: 'spring', bounce: 0.16, duration: 0.9 }}
          onAnimationComplete={() => { if (pouso) { setVoo(null); setPouso(null) } }}
        >
          <Retrato personagem={personagem} style={{ height: '100%' }} />
        </motion.div>
      )}

      {noFim && fotos.length > 0 && (
        <div className="uni-camada-cheia uni-fim">
          <Mural fotos={fotos} />
          {fase === 'cadastro' && <Desbloqueio chamada="Preenche seus dados pra ver o que combina com você." autorizacao={AUTORIZACAO} aoEnviar={() => som.tocar('sucesso')} aoDesbloquear={abrirFinal} />}
        </div>
      )}

      <AnimatePresence>
        {fase === 'final' && personagem && (
          <motion.div key="final" className="uni-camada-cheia uni-final" style={{ zIndex: 20 }} exit={{ opacity: 0, transition: { duration: 0.45 } }}>
            <Final edicao="uni" respostas={respostas} personagem={personagem} nome={NOMES[personagem]} aoRever={refazer} aoSair={aoSair} som={somFinal} efeito={som.resultado} mudo={mudo} aoAlternarSom={alternarSom} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
