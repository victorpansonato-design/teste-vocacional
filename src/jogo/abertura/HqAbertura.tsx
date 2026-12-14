/**
 * Abertura da HQ: do "Começar o jogo" até a primeira decisão, com o personagem escolhido
 * (Lia, Caio ou Victor: mesmo roteiro, mesma câmera, arte e voz de cada um).
 *
 *   close (personagem fala) → a câmera recua e revela o prédio → toque na porta → puxador → toque, a
 *   porta range e a câmera atravessa a fresta → escada (fala) → toque, a câmera sobe até a oficina →
 *   fala → inserto do protótipo aceso → o orbe do guia aparece ("fui eu") → desafio e escolha
 *   (fotos reais ou as próprias bancadas) → reação do guia → continua…
 *
 * Princípios:
 *  - A arte é a original, inteira, sem retoque. Só a câmera se move (camera.ts) e as camadas se
 *    fundem; os pontos clicáveis são botões presos à arte (andam junto com a câmera).
 *  - Nada "teleporta": cada troca de plano é um movimento de câmera que entra no próximo quadro
 *    (aproxima até a porta, atravessa a fresta, sobe a escada), como andar no Street View.
 *  - As falas são gravadas (falas.ts). A legenda anda pelo instante de cada letra; o close pisca.
 *    Sem áudio (aparelho sem Web Audio, mudo), tudo roda pelo mesmo relógio, em silêncio.
 *  - Um único roteiro assíncrono; trocar de sessão (sair, rever) cancela tudo o que estava agendado.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from 'motion/react'
import { ArrowRight, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { aberturaVista, cadastroCompleto, marcarAberturaVista } from '@/progresso/salvo'
import { Desbloqueio } from '../final/Desbloqueio'
import { criarContador, useContador, type Contador } from './letras'
import { Orbe, type EstadoOrbe } from '@/components/orbe/Orbe'
import { GUIAS, type GuiaId } from '@/conversa/roteiro'
import { audio, audioSuportado } from '@/voz/audio'
import type { Atividade } from '../conteudo'
import { DECISOES, type Decisao } from '../teste/decisoes'
import type { Respostas } from '../teste/diagnostico'
import creditosFotos from '../../../public/jogo/escolhas/creditos.json'
import { Escolhas, type OpcaoCartao } from './Escolhas'
import { Final } from '../final/Final'
import { Piscada } from './Piscada'
import type { PersonagemId } from '../EscolhaPersonagem'
import { curvas, misturar, transformar, type Camera, type Curva } from './camera'
import { artesDe, CENA, NOMES, objetosDa, piscadaDe, posicaoDoSapo, salasNoMapa, type Alvo, type PlanoId, type SalaDaJornada } from './cenas'
import { FALAS, type ChaveFalaAbertura } from './falas'
import { ditosAte, falaPorTexto, manifesto, prepararFala, type FalaPronta } from './falasGravadas'
import { Inspecao, PainelCida, QuadroFinal, Segurar } from './Interacoes'
import { tremer, vibrar } from './juice'
import { FichaCompleta, SeloFicha } from '../jogador/Ficha'
import { Ganho, type DadosGanho } from '../jogador/Ganho'
import { ficha as fichaDe, ganhoDa, itemDa } from '../jogador/jogador'
import { CIDA_JANELA, CIDA_LIGA, PISTAS, PROTOTIPO, reacaoDaCida, type Pista, type ReacaoCida } from '../salas/laboratorio'
import { Antena, Mecanica, type TipoMecanica } from '../salas/Mecanicas'
import { agradecimento, CIDA_COMBINADO, cidaAntes, cidaDepois, EXTRAS, quemRecebe } from '../salas/salas'
import { criarSomAbertura } from './somAbertura'
import './hq-abertura.css'

type Props = {
  guia: GuiaId
  personagem: PersonagemId
  mudoInicial: boolean
  aoSair: () => void
  /** Respostas de uma partida interrompida: a HQ volta pelo mapa, na primeira sala sem resposta. */
  retomar?: Respostas | null
  /** A cada decisão (para salvar o progresso no aparelho). */
  aoProgresso?: (r: Respostas) => void
  /** Partida terminada (vai para o histórico de resultados). */
  aoResultado?: (r: Respostas, extras: { sapos: number }) => void
}


const ESCOLHAS: { id: Atividade; rotulo: string; foto: string; alt: string; alvo: Alvo; insert: 'prototipo' | 'escuta' }[] = [
  { id: 'prototipo', rotulo: 'Montar e testar', foto: '/jogo/escolhas/montar-testar.webp', alt: 'Mão segurando um ferro de solda sobre uma placa de circuito.', alvo: CENA.oficina.alvoPrototipo, insert: 'prototipo' },
  { id: 'pessoas', rotulo: 'Ouvir quem vai usar', foto: '/jogo/escolhas/ouvir.webp', alt: 'Uma pessoa anota enquanto conversa com outra, sentadas frente a frente.', alvo: CENA.oficina.alvoEscuta, insert: 'escuta' },
]

/** Descrição de cada foto (alt), dos créditos das fotos das escolhas. */
const ALT: Record<string, string> = Object.fromEntries((creditosFotos as { id: string; descricao: string }[]).map((c) => [c.id, c.descricao]))
const cartoes = (d: Decisao): OpcaoCartao[] => d.opcoes.map((o) => ({ id: o.id, rotulo: o.rotulo, foto: o.foto, alt: ALT[o.id] ?? o.rotulo }))
const centro = (r?: { x: number; y: number; w: number; h: number }) => (r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: 0.5, y: 0.5 })

class Cancelado extends Error {}

// ───────────── componente ─────────────

type FalaNaTela = { quem: 'avatar' | 'guia'; texto: string }

export function HqAbertura({ guia, personagem, mudoInicial, aoSair, retomar, aoProgresso, aoResultado }: Props) {
  const retomarRef = useRef(retomar ?? null)
  const progressoRef = useRef(aoProgresso)
  progressoRef.current = aoProgresso
  const resultadoRef = useRef(aoResultado)
  resultadoRef.current = aoResultado
  const reduzir = useReducedMotion() ?? false
  const { nome: nomeGuia, cor } = GUIAS[guia]
  const nome = NOMES[personagem]
  const [ARTES] = useState(() => artesDe(personagem))
  const piscada = piscadaDe(personagem)
  const [som] = useState(criarSomAbertura)
  const [mudo, setMudo] = useState(mudoInicial)
  const mudoRef = useRef(mudoInicial)

  const [planos, setPlanos] = useState<PlanoId[]>([])
  const [fala, setFala] = useState<FalaNaTela | null>(null)
  // letras já ditas da fala do guia/personagem e da Dona Cida: fora do estado da cena (ver letras.ts)
  const [ditas] = useState(criarContador)
  const [ditasCida] = useState(criarContador)
  const [alvos, setAlvos] = useState<Alvo[]>([])
  const [guiaNaTela, setGuiaNaTela] = useState(false)
  const [estadoOrbe, setEstadoOrbe] = useState<EstadoOrbe>('ocioso')
  // escolha em andamento: cartões com fotos + objetos tocáveis na arte
  const [escolha, setEscolha] = useState<{ titulo: string; opcoes: OpcaoCartao[]; maximo: number } | null>(null)
  const [marcadas, setMarcadas] = useState<string[]>([])
  const [concluida, setConcluida] = useState(false)
  // salas acesas (progresso e mapa), passagem pelo batente, resultado
  const [acesas, setAcesas] = useState<string[]>([])
  // quem já viu a abertura pode pulá-la (vai direto para a oficina, onde o guia aparece)
  const [podePular] = useState(aberturaVista)
  const [naAbertura, setNaAbertura] = useState(false)
  // fim: a carteirinha que desbloqueia o resultado (contato e aceite, uma vez por aparelho)
  const [desbloqueio, setDesbloqueio] = useState(false)
  const aoDesbloquear = useRef<(() => void) | null>(null)
  const pularRef = useRef(false)
  const [jornada, setJornada] = useState(false)
  const [batente, setBatente] = useState(0)
  const [resultado, setResultado] = useState<Respostas | null>(null)
  const [faixas, setFaixas] = useState(true)
  const [ledAceso, setLedAceso] = useState(false)
  const [rodada, setRodada] = useState(0)
  // camada de jogo: ficha (atributos + itens), ganho depois da escolha, a Dona Cida e as interações
  const [respostasVivas, setRespostasVivas] = useState<Respostas>({})
  const [pulsoFicha, setPulsoFicha] = useState(0)
  const [fichaAberta, setFichaAberta] = useState(false)
  const [ganho, setGanho] = useState<DadosGanho | null>(null)
  const [cida, setCida] = useState<{ expressao: string; ligacao: boolean; imagem?: string; fala: { texto: string } } | null>(null)
  const [alarme, setAlarme] = useState(false)
  const [segurar, setSegurar] = useState<{ x: number; y: number } | null>(null)
  const [inspecao, setInspecao] = useState<Pista | null>(null)
  const [pistas, setPistas] = useState<{ vistas: number; total: number } | null>(null)
  // o personagem em cena (de costas, entrando na sala) e o sapinho escondido de cada sala
  const [costas, setCostas] = useState(false)
  const [sapo, setSapo] = useState<{ plano: PlanoId; sala: string; x: number; y: number } | null>(null)
  const [sapos, setSapos] = useState<string[]>([])
  const saposRef = useRef(sapos)
  saposRef.current = sapos
  const [sapoPulo, setSapoPulo] = useState(0)
  const [avisoGrade, setAvisoGrade] = useState('')
  // o gesto da sala (é a própria escolha), a antena do terraço e o relógio da emergência
  const [mecanica, setMecanica] = useState<{ tipo: TipoMecanica; titulo: string; opcoes: OpcaoCartao[] } | null>(null)
  const [antena, setAntena] = useState(false)
  const [relogio, setRelogio] = useState<{ total: number; resta: number } | null>(null)
  const aoEscolherMecanica = useRef<((id: string) => void) | null>(null)
  // o final na casa da Dona Cida: quadros de HQ em tela cheia
  const [quadroFinal, setQuadroFinal] = useState<{ imagem: string; legenda?: string; pingente?: string; personagem?: string; apertar?: boolean } | null>(null)
  const aoApertarFinal = useRef<(() => void) | null>(null)
  const aoAntenaFim = useRef<(() => void) | null>(null)
  const pularFala = useRef<(() => void) | null>(null)
  const aoSegurarFim = useRef<(() => void) | null>(null)
  const aoFecharInspecao = useRef<(() => void) | null>(null)
  const aoPistasPronto = useRef<(() => void) | null>(null)
  const aoToqueCida = useRef<(() => void) | null>(null)
  const aoPularGanho = useRef<(() => void) | null>(null)

  const palco = useRef<HTMLDivElement>(null)
  const negro = useRef<HTMLDivElement>(null)
  const tela = useRef({ w: 390, h: 844 })
  const camadas = useRef(new Map<PlanoId, HTMLDivElement>())
  const cameras = useRef(new Map<PlanoId, Camera>())
  const montados = useRef(new Map<PlanoId, () => void>())
  const sessao = useRef(0)
  const aoTocarAlvo = useRef<((a: Alvo) => void) | null>(null)
  const aoTocarOpcao = useRef<((id: string) => void) | null>(null)
  const aoConfirmar = useRef<(() => void) | null>(null)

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
    /** `manter`: a pergunta fica no balão até a escolha (quem se distrai não perde o que responder). */
    const falar = async (chave: ChaveFalaAbertura, quem: 'avatar' | 'guia', manter = false) => {
      const f = await prepararFala(chave, quem === 'avatar' ? personagem : guia)
      ctx.checar()
      if (!f) return
      await dizer(f, quem, manter)
    }

    /**
     * Diz uma fala: a legenda anda pelo instante de cada letra. Tocar no balão (ou na legenda) pula:
     * a frase aparece inteira e a cena segue — quem lê rápido não espera a voz terminar.
     */
    const dizer = async (f: FalaPronta, quem: 'avatar' | 'guia', manter: boolean) => {
      let pulou = false
      let soltar!: () => void
      const pulo = new Promise<void>((r) => (soltar = r))
      pularFala.current = () => { if (pulou) return; pulou = true; audio.parar(); soltar() }
      ditas.mudar(0)
      setFala({ quem, texto: f.legenda })
      if (quem === 'guia') setEstadoOrbe('falando')
      som.abaixar(true)
      const atualizar = (ms: number) => {
        if (!ctx.vivo() || pulou) return
        const n = ditosAte(f.tempos, ms)
        ditas.mudar(n)
      }
      let tocou = false
      if (f.url && audioSuportado && !mudoRef.current && audio.contexto?.state === 'running') {
        tocou = await audio.tocar(f.url, (_p, ms) => atualizar(ms))
      }
      if (!tocou && !pulou) {
        // sem som: mesmo relógio, em silêncio (legenda no ritmo da voz gravada)
        await Promise.race([
          tempo(f.duracao, (t) => { audio.simulado = t < 1 && !pulou ? 0.35 + 0.25 * Math.sin(t * 60) : 0; atualizar(t * f.duracao) }, true),
          pulo,
        ])
        audio.simulado = 0
      }
      ctx.checar()
      ditas.mudar(f.legenda.length)
      som.abaixar(false)
      if (quem === 'guia') setEstadoOrbe('ocioso')
      if (manter) { pularFala.current = null; return }
      if (!pulou) await Promise.race([esperar(quem === 'avatar' ? 650 : 450), pulo])
      pularFala.current = null
      setFala(null)
    }

    /** O que a escolha rendeu: atributos que subiram, o item e o nível (voam para o selo da ficha). */
    const mostrarGanho = async (d: Decisao, id: string, respostas: Respostas) => {
      const atual = fichaDe(respostas)
      setRespostasVivas({ ...respostas })
      setGanho({ atributos: ganhoDa(d, id).map(({ nome: n, forte }) => ({ nome: n, forte })), item: itemDa(d, id), nivel: atual.nivel })
      som.tocar('item')
      vibrar('item')
      await Promise.race([esperar(reduzir ? 1200 : 2900), new Promise<void>((r) => { aoPularGanho.current = r })])
      aoPularGanho.current = null
      setGanho(null)
      setPulsoFicha((n) => n + 1)
      som.tocar('nivel')
    }

    /** A Dona Cida em quadrinho: cada fala aparece no ritmo de leitura; toque adianta. */
    const cidaFala = async (r: ReacaoCida) => {
      if (r.ligacao) { som.tocar('toque'); vibrar('pista'); await esperar(260); som.tocar('toque') }
      // a voz da Dona Cida (gravada uma vez): as falas desta reação já começam a carregar juntas
      const falas = r.falas.map((texto) => falaPorTexto('cida', texto))
      for (const [i, texto] of r.falas.entries()) {
        const f = await falas[i]
        ctx.checar()
        if (i === 0) for (const p of falas) void p.then((x) => { if (x.url) void audio.carregar(x.url) })
        let pulou = false
        let soltar!: () => void
        const toque = new Promise<void>((res) => (soltar = res))
        aoToqueCida.current = () => { if (!pulou) { pulou = true; audio.parar(); soltar() } }
        ditasCida.mudar(0)
        setCida({ expressao: r.expressao, ligacao: r.ligacao, imagem: r.imagem, fala: { texto } })
        const atualizar = (ms: number) => { if (!pulou && ctx.vivo()) ditasCida.mudar(ditosAte(f.tempos, ms)) }
        som.abaixar(true)
        let tocou = false
        if (f.url && audioSuportado && !mudoRef.current && audio.contexto?.state === 'running') {
          tocou = await Promise.race([audio.tocar(f.url, (_p, ms) => atualizar(ms)), toque.then(() => true)])
        }
        if (!tocou && !pulou) await Promise.race([tempo(f.duracao, (t) => atualizar(t * f.duracao), true), toque])
        som.abaixar(false)
        ctx.checar()
        ditasCida.mudar(texto.length)
        let seguir!: () => void
        const proximo = new Promise<void>((res) => (seguir = res))
        aoToqueCida.current = () => seguir()
        // com voz, a pausa é só para respirar; sem voz, dá tempo de ler
        await Promise.race([esperar(tocou ? 700 : 2600), proximo])
      }
      aoToqueCida.current = null
      setCida(null)
    }

    /**
     * Laboratório jogável (fatia vertical): alarme → segurar para desligar → investigar as pistas.
     * Investigar é livre e não pontua; a decisão continua sendo a pergunta gravada, com as fotos.
     */
    const laboratorioJogavel = async (plano: PlanoId) => {
      setAlarme(true)
      som.alarmeTocar()
      vibrar('alarme')
      tremer(palco.current, 7, 520)
      void falar('lab.alarme', 'guia', true)
      await new Promise<void>((ok) => { aoSegurarFim.current = ok; setSegurar(PROTOTIPO) })
      ctx.checar()
      aoSegurarFim.current = null
      setSegurar(null)
      setAlarme(false)
      som.alarmeParar()
      som.tocar('desarmar')
      vibrar('desarmar')
      setFala(null)
      await falar('lab.desarmado', 'avatar')
      void falar('lab.investigar', 'guia', true)
      const vistas = new Set<string>()
      const volta = { ...(cameras.current.get(plano) ?? { x: 0.5, y: 0.5, z: 1 }) }
      await new Promise<void>((ok) => {
        const mostrar = () => {
          setAlvos(PISTAS.map((p) => ({ plano, x: p.x, y: p.y, rotulo: p.rotulo, dica: p.rotulo, opcao: `pista:${p.id}`, visto: vistas.has(p.id) })))
          setPistas({ vistas: vistas.size, total: PISTAS.length })
        }
        mostrar()
        aoPistasPronto.current = () => ok()
        aoTocarAlvo.current = (a) => {
          const p = PISTAS.find((x) => `pista:${x.id}` === a.opcao)
          if (!p) return
          setAlvos([])
          setPistas(null)
          som.tocar('pista')
          vibrar('pista')
          void (async () => {
            await mover(plano, p.zoom, 650, 'entrada')
            setInspecao(p)
            await new Promise<void>((r) => { aoFecharInspecao.current = r })
            aoFecharInspecao.current = null
            setInspecao(null)
            vistas.add(p.id)
            await mover(plano, volta, 520, 'suave')
            if (vistas.size === PISTAS.length) ok()
            else mostrar()
          })().catch(() => {})
        }
      })
      ctx.checar()
      aoTocarAlvo.current = null
      aoPistasPronto.current = null
      setAlvos([])
      setPistas(null)
      setFala(null)
    }

    const tocarAlvo = (lista: Alvo[]) => new Promise<Alvo>((ok) => {
      setAlvos(lista)
      aoTocarAlvo.current = (a) => { aoTocarAlvo.current = null; setAlvos([]); som.tocar('toque'); ok(a) }
    })

    /** Baixa a imagem de um plano (e as fotos de uma decisão) antes de precisar dela. */
    const baixar = (id: PlanoId) => { const i = new Image(); i.src = ARTES[id].src }
    const baixarFotos = (d?: Decisao) => { for (const o of d?.opcoes ?? []) { const i = new Image(); i.src = o.foto } }

    /** Uma decisão: cartões com fotos e, se houver, os objetos da cena. Devolve os ids escolhidos. */
    const escolher = (d: Decisao, objetos: Alvo[], tipo?: TipoMecanica) => new Promise<string[]>((ok) => {
      const maximo = d.escolhas ?? 1
      let marcadasAgora: string[] = []
      const concluir = (ids: string[]) => {
        aoTocarOpcao.current = null
        aoTocarAlvo.current = null
        aoConfirmar.current = null
        aoEscolherMecanica.current = null
        setMarcadas(ids)
        setConcluida(true)
        setAlvos([])
        setFala(null)
        som.tocar('escolha')
        ok(ids)
      }
      setMarcadas([])
      setConcluida(false)
      if (maximo > 1) setFala(null) // na grade, a pergunta fica escrita sobre as fotos
      if (tipo) {
        // a sala tem um gesto: ele é a escolha (sem os anéis na cena, para não ter dois jeitos competindo)
        aoEscolherMecanica.current = (id) => concluir([id])
        setMecanica({ tipo, titulo: d.titulo ?? d.pergunta, opcoes: cartoes(d) })
        return
      }
      setEscolha({ titulo: d.titulo ?? d.pergunta, opcoes: cartoes(d), maximo })
      setAlvos(objetos)
      aoTocarAlvo.current = (a) => { if (a.opcao) concluir([a.opcao]) }
      aoTocarOpcao.current = (id) => {
        if (maximo === 1) { concluir([id]); return }
        som.tocar('toque')
        if (!marcadasAgora.includes(id) && marcadasAgora.length >= maximo) {
          // já tem o máximo: não troca escondido — avisa e deixa a pessoa desmarcar
          setAvisoGrade(`Você já escolheu ${maximo}. Toque numa marcada pra trocar.`)
          vibrar('pista')
          return
        }
        setAvisoGrade('')
        marcadasAgora = marcadasAgora.includes(id) ? marcadasAgora.filter((x) => x !== id) : [...marcadasAgora, id]
        setMarcadas(marcadasAgora)
      }
      aoConfirmar.current = () => { if (marcadasAgora.length) concluir(marcadasAgora) }
    })

    /**
     * Passagem entre duas salas pelo batente (referência: INK Studio, Occult Office e The Messenger Boy):
     * a câmera avança, um batente escuro atravessa a tela e, quando cobre tudo, o quadro troca por trás.
     */
    const passagem = async (de: PlanoId, para: PlanoId, chegada: Camera, rumo: Camera) => {
      som.tocar('whoosh')
      void mover(de, rumo, 950, 'entrada')
      setBatente((n) => n + 1)
      await esperar(reduzir ? 0 : 470)
      await entrar(para, { ...chegada, z: chegada.z * 1.22 }, 1)
      sair(de)
      await mover(para, chegada, 1000, 'suave')
    }

    /** O final da história: a Dona Cida testa o botão que você montou (pingente do ateliê, rede do terraço). */
    const testeNaCasaDaCida = async (respostas: Respostas) => {
      const atelie = DECISOES.find((d) => d.id === 'atelie')!
      const pingente = itemDa(atelie, respostas.atelie?.[0] ?? '')?.icone
      setFaixas(true)
      setGuiaNaTela(false)
      setQuadroFinal({ imagem: '/jogo/final/cida-casa.webp', legenda: 'No dia seguinte, na casa da Dona Cida.' })
      void som.explorar(false)
      void som.ambiente('interior', 1.2)
      await esperar(1400)
      setFaixas(false)
      await cidaFala({ expressao: 'neutra', ligacao: false, falas: [CIDA_COMBINADO] })
      // você aperta o botão no peito dela
      setQuadroFinal({ imagem: '/jogo/final/cida-pingente-mao.webp', legenda: 'Aperte o botão da Dona Cida.', pingente })
      await new Promise<void>((ok) => { aoApertarFinal.current = ok })
      ctx.checar()
      aoApertarFinal.current = null
      som.tocar('bip')
      tremer(palco.current, 5, 420)
      await esperar(900)
      setQuadroFinal({ imagem: '/jogo/final/cida-porta.webp', legenda: quemRecebe(respostas) })
      await esperar(1300)
      setQuadroFinal({ imagem: '/jogo/final/cida-porta.webp', legenda: `${nome} chegou em três minutos.`, personagem: `/jogo/personagens/${personagem}/frente.webp` })
      som.tocar('passos')
      await esperar(500)
      await falar('avatar.porta', 'avatar')
      setQuadroFinal({ imagem: '/jogo/final/cida-casa.webp' })
      await cidaFala({ expressao: 'aliviada', ligacao: false, falas: agradecimento(respostas, nome) })
      setQuadroFinal(null)
      setGuiaNaTela(true)
    }

    /** As decisões 2 a 9 e o resultado. */
    async function percorrerPredio(respostas: Respostas, saida: PlanoId | null) {
      const mapa = salasNoMapa()
      baixar('mapa'); baixar('mapa-aceso')
      const pendentes = DECISOES.slice(1, 8).filter((d) => !respostas[d.id]?.length)
      const primeira = (pendentes[0] ?? DECISOES[1]).sala as SalaDaJornada
      baixar(`sala:${primeira}`); baixar(`acesa:${primeira}`); baixarFotos(pendentes[0])
      setJornada(true)
      setRespostasVivas({ ...respostas })
      const respondidas = DECISOES.slice(0, 8).filter((d) => respostas[d.id]?.length).map((d) => d.sala as string)
      setAcesas(respondidas)
      if (saida) {
        // o mapa do prédio: a oficina já acesa; o guia apresenta a Dona Cida
        await entrar('mapa', { ...centro(mapa.oficina), z: 2.6 })
        som.tocar('rajada')
        void opacidade(saida, 0, 800)
        await opacidade('mapa', 1, 800)
        sair(saida)
        sair('oficina')
        void som.zumbido(false)
        void som.explorar(true)
        const apresentacao = falar('guia.predio', 'guia')
        await mover('mapa', { x: 0.5, y: 0.5, z: 1 }, 3400, 'cinema')
        await apresentacao
      } else {
        // retomada: o prédio aparece do escuro com as salas já acesas, e a câmera segue para a próxima
        void som.ambiente('interior', 1.4)
        void som.explorar(true)
        await entrar('mapa', { x: 0.5, y: 0.5, z: 1.25 }, 1)
        setGuiaNaTela(true)
        void escurecer(0, 1200)
        await mover('mapa', { x: 0.5, y: 0.5, z: 1 }, 2200, 'cinema')
        setFaixas(false)
      }

      let atual: PlanoId = 'mapa'
      for (const d of pendentes) {
        const sala = d.sala as SalaDaJornada
        const abandonada = `sala:${sala}` as const
        const acesa = `acesa:${sala}` as const
        const chegada = { x: 0.5, y: 0.5, z: 1 }
        // a próxima sala já vai baixando enquanto esta acontece
        const seguinte = DECISOES[DECISOES.indexOf(d) + 1]
        if (seguinte && seguinte.sala !== 'janela') { baixar(`sala:${seguinte.sala as SalaDaJornada}`); baixar(`acesa:${seguinte.sala as SalaDaJornada}`) }
        else { baixar('terraco-noite'); baixar('predio-aceso') }
        baixarFotos(seguinte)
        void som.ambiente(sala === 'terraco' ? 'exterior' : 'interior', 1.4)
        setFaixas(true)
        // o personagem comenta o que vê já enquanto entra (fala curta; nunca puxa para uma das opções)
        const chaveSala = `avatar.sala.${sala}` as ChaveFalaAbertura
        const comentar = () => (chaveSala in FALAS ? esperar(reduzir ? 0 : 500).then(() => falar(chaveSala, 'avatar')) : Promise.resolve())
        let comentario: Promise<void> = Promise.resolve()
        if (atual === 'mapa') {
          // a pessoa escolhe entrar: a próxima sala pisca no mapa e espera o toque (depois, o mergulho)
          setFaixas(false)
          await tocarAlvo([{ plano: 'mapa', ...centro(mapa[sala]), rotulo: d.nomeSala, dica: 'Toque na sala pra entrar' }])
          setFaixas(true)
          som.tocar('whoosh')
          comentario = comentar()
          const ida = mover('mapa', { ...centro(mapa[sala]), z: 3.2 }, 1150, 'entrada')
          await esperar(reduzir ? 0 : 680)
          await entrar(abandonada, { ...chegada, z: 1.4 })
          void opacidade(abandonada, 1, 470)
          await ida
          sair('mapa')
          await mover(abandonada, chegada, 1200, 'suave')
        } else {
          comentario = comentar()
          await passagem(atual, abandonada, chegada, { ...(cameras.current.get(atual) ?? chegada), x: 0.86, z: 1.7 })
        }
        som.intensidade(0.35 + 0.05 * DECISOES.indexOf(d))
        setFaixas(false)
        const posSapo = posicaoDoSapo(sala)
        setSapo(posSapo ? { plano: abandonada, sala, ...posSapo } : null)
        // o personagem entra na sala (de costas, em primeiro plano) e sai de cena quando a ação começa
        setCostas(true)
        const saiDeCena = Promise.all([comentario, esperar(reduzir ? 300 : 1400)]).then(() => setCostas(false), () => {})
        const extra = EXTRAS[sala] ?? {}
        // nas salas com ação logo de cara, o personagem sai de cena antes; nas outras a pergunta entra
        // logo depois do comentário
        if (sala === 'laboratorio' || extra.antena) await saiDeCena
        else await comentario
        if (sala === 'laboratorio') await laboratorioJogavel(abandonada)
        const antes = cidaAntes(sala, respostas, nome)
        if (antes) await cidaFala(antes)
        if (extra.antena) {
          // terraço: girar a antena até o sinal pegar (depois vem a escolha de como espalhar o sinal)
          void falar('terraco.antena', 'guia', true)
          await new Promise<void>((ok) => { aoAntenaFim.current = ok; setAntena(true) })
          ctx.checar()
          aoAntenaFim.current = null
          setAntena(false)
          setFala(null)
        }
        if (extra.relogio) {
          // a emergência ganha imagem: a Dona Cida no chão da cozinha, calma, com o pingente — o botão funcionou
          setQuadroFinal({ imagem: '/jogo/final/cida-queda.webp', legenda: 'O botão tocou na casa da Dona Cida.' })
          som.tocar('bip')
          vibrar('alarme')
          await esperar(reduzir ? 800 : 2400)
          setQuadroFinal(null)
        }
        await falar(`d.${d.id}.pergunta`, 'guia', true)
        // emergência: o relógio corre até o SAMU chegar (sem penalidade; ao zerar, o guia acalma)
        let pararRelogio = () => {}
        if (extra.relogio) {
          const total = extra.relogio
          som.alarmeTocar()
          setRelogio({ total, resta: total })
          let resta = total
          const t = window.setInterval(() => {
            resta -= 1
            setRelogio({ total, resta: Math.max(0, resta) })
            if (resta <= 0) { window.clearInterval(t); som.alarmeParar(); setRelogio(null); void falar('enfermaria.relogio', 'guia', true) }
          }, 1000)
          pararRelogio = () => { window.clearInterval(t); som.alarmeParar(); setRelogio(null) }
        }

        const objetos = objetosDa(sala, d.opcoes.map((o) => o.id))
        const [id] = await escolher(d, d.opcoes.map((o) => ({ plano: abandonada, ...objetos[o.id], rotulo: o.rotulo, dica: '', opcao: o.id })), extra.mecanica)
        pararRelogio()
        respostas[d.id] = [id]
        progressoRef.current?.({ ...respostas })
        await esperar(550)
        setEscolha(null)
        setMecanica(null)
        setFaixas(true)
        // a sala acende: mesma composição, luz e vida; a câmera vai até o objeto escolhido
        const foco = { ...objetos[id], z: 1.3 }
        setSapo(null)
        await entrar(acesa, cameras.current.get(abandonada) ?? chegada)
        som.tocar('luz')
        som.acender()
        void mover(abandonada, foco, 1700, 'cinema')
        void mover(acesa, foco, 1700, 'cinema')
        await opacidade(acesa, 1, 950)
        sair(abandonada)
        setAcesas((a) => [...a, sala])
        vibrar('luz')
        // o ganho e a reação do guia ao mesmo tempo (o ritmo não pode pesar entre uma sala e outra)
        await Promise.all([mostrarGanho(d, id, respostas), falar(`o.${id}.reacao`, 'guia')])
        setFaixas(false)
        const depois = sala === 'laboratorio' ? reacaoDaCida(id, nome) : cidaDepois(id)
        if (depois) await cidaFala(depois)
        atual = acesa
      }

      // o prédio inteiro aceso
      await entrar('mapa', { x: 0.5, y: 0.5, z: 1.5 })
      som.tocar('revelar')
      som.intensidade(0.8)
      void opacidade(atual, 0, 700)
      await opacidade('mapa', 1, 700)
      sair(atual)
      await Promise.all([mover('mapa', { x: 0.5, y: 0.5, z: 1 }, 2200, 'cinema'), esperar(400).then(() => falar('avatar.predio-aceso', 'avatar'))])

      // o teste combinado na casa da Dona Cida: você aperta o botão que montou, a ajuda chega
      await testeNaCasaDaCida(respostas)

      // a última: no terraço, à noite
      const janela = DECISOES[8]
      som.precarregarMusicas() // o Wrapped vem logo depois: as músicas baixam durante a última escolha
      void som.ambiente('exterior', 1.6)
      await entrar('terraco-noite', { x: 0.5, y: 0.45, z: 1.25 })
      void opacidade('mapa', 0, 900)
      await opacidade('terraco-noite', 1, 900)
      sair('mapa')
      void mover('terraco-noite', { x: 0.5, y: 0.5, z: 1.05 }, 9000, 'linear')
      setFaixas(false)
      await falar(`d.${janela.id}.pergunta`, 'guia', true)
      respostas[janela.id] = await escolher(janela, [])
      await esperar(500)
      setEscolha(null)

      // fecho: o prédio aceso por fora e o resultado
      setFaixas(true)
      await entrar('predio-aceso', { x: 0.5, y: 0.5, z: 1.3 })
      void opacidade('terraco-noite', 0, 1100)
      await opacidade('predio-aceso', 1, 1100)
      sair('terraco-noite')
      void mover('predio-aceso', { x: 0.5, y: 0.5, z: 1 }, 6000, 'cinema')
      await falar('guia.final', 'guia')
      if (!cadastroCompleto()) {
        await falar('guia.desbloquear', 'guia')
        await new Promise<void>((ok) => { aoDesbloquear.current = ok; setDesbloqueio(true) })
        ctx.checar()
        aoDesbloquear.current = null
        setDesbloqueio(false)
        som.tocar('revelar')
      }
      await falar('guia.resultado', 'guia')
      setFaixas(false)
      som.intensidade(0.3)
      await escurecer(0.55, 900)
      setResultado({ ...respostas })
      resultadoRef.current?.({ ...respostas }, { sapos: saposRef.current.length })
    }

    async function roteiro() {
      void som.precarregar()
      // deixa as falas e os quadros prontos para não haver espera no meio da cena
      // só a abertura agora; as salas do prédio são baixadas uma à frente, durante a jornada
      for (const id of Object.keys(ARTES) as PlanoId[]) if (!/^(sala:|acesa:|mapa|terraco-noite|predio-aceso)/.test(id)) baixar(id)
      void manifesto('cida')
      for (const v of [personagem, guia]) void manifesto(v).then((m) => { if (m) for (const it of Object.values(m)) void audio.carregar(`/audio/abertura/${v}/${it.arquivo}`) })
      setFaixas(true)
      if (negro.current) negro.current.style.opacity = '1'
      som.iniciar()
      void som.ambiente('exterior')
      som.intensidade(0.15)

      // partida interrompida: pula a abertura e volta pelo mapa
      // (não zera aqui: no modo estrito o efeito roda duas vezes; quem zera é o "Fazer de novo")
      const retomada = retomarRef.current
      if (retomada?.oficina?.length) {
        await percorrerPredio({ ...retomada }, null)
        return
      }

      const pulou = pularRef.current
      pularRef.current = false
      if (pulou) {
        // pulou a abertura: direto na oficina, com o zumbido do protótipo
        void som.ambiente('interior', 0.8)
        void som.zumbido(true)
        som.intensidade(0.5)
        await entrar('oficina', CENA.oficina.geral, 1)
        await escurecer(0, 700)
      } else {
      setNaAbertura(true)
      // 1. close: o personagem olha para a gente e desconfia
      await entrar('close', CENA.close.inicio, 1)
      await escurecer(0, 1100)
      void mover('close', CENA.close.fim, 11000, 'linear')
      await esperar(500)
      await falar('avatar.close', 'avatar')

      // 2. o plano abre: do rosto do personagem para o prédio abandonado
      await entrar('chegada', CENA.chegada.rosto)
      som.tocar('rajada')
      void mover('close', { ...CENA.close.fim, z: 1.32 }, 900, 'entrada')
      void opacidade('chegada', 1, 750)
      await mover('chegada', CENA.chegada.geral, 2800, 'cinema')
      sair('close')
      setFaixas(false)
      await esperar(250)
      // a vizinha na janela: a Dona Cida aparece antes de tudo (e o mistério da luz lá em cima)
      await cidaFala(CIDA_JANELA(nome))

      // 3–6. Um toque na porta e o personagem entra: um movimento só, sempre para a frente.
      // Cada corte acontece com a câmera em velocidade e o quadro seguinte continua na mesma
      // direção (nunca começa perto para depois recuar). As fusões são curtas (~200 ms): duas
      // composições diferentes sobrepostas por muito tempo parecem "fantasma".
      await tocarAlvo([CENA.chegada.porta])
      setFaixas(true)
      // a caminhada até a porta; o corte para o close acontece ainda andando
      const caminhada = mover('chegada', CENA.chegada.andando, 1250, 'cinema')
      await esperar(reduzir ? 0 : 850)
      await entrar('puxador', CENA.puxador.pronto)
      const encosta = mover('puxador', CENA.puxador.encosta, 650, 'suave')
      await opacidade('puxador', 1, 200)
      sair('chegada')
      void caminhada
      await encosta

      // 4–5. a mão puxa a porta (rangido) e a câmera vai, num movimento contínuo, da mão para a
      // fresta: começa devagar (a porta pesa) e acelera para dentro do escuro do hall
      som.tocar('porta')
      void som.ambiente('interior', 2.2)
      som.intensidade(0.32)
      const fresta = mover('puxador', CENA.puxador.fresta, 1400, 'acelera')
      await esperar(reduzir ? 0 : 1000)
      await escurecer(1, 400)
      await fresta
      await entrar('escada', CENA.escada.entra, 1)
      sair('puxador')
      const olhar = mover('escada', CENA.escada.olha, 2400, 'suave')
      await escurecer(0, 480)

      // 6. a escada: a luz lá em cima; o personagem comenta e a câmera sobe com os passos,
      // acelerando até a porta lá em cima; a oficina entra ainda em movimento
      await Promise.all([olhar, falar('avatar.escada', 'avatar')])
      som.tocar('passos')
      const subida = mover('escada', CENA.escada.subindo, 1700, 'entrada')
      await esperar(reduzir ? 0 : 1480)
      await entrar('oficina', CENA.oficina.geral)
      const chegarOficina = mover('oficina', CENA.oficina.observa, 5600, 'suave')
      await opacidade('oficina', 1, 220)
      await subida
      sair('escada')
      void som.zumbido(true)
      som.intensidade(0.5)

      // a oficina: alguém esteve aqui
      await esperar(500)
      await falar('avatar.oficina', 'avatar')
      // o movimento da oficina termina sozinho durante o inserto do protótipo (antes do guia aparecer)
      void chegarOficina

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
      }
      setNaAbertura(false)
      marcarAberturaVista()
      som.tocar('revelar')
      som.intensidade(0.75)
      setGuiaNaTela(true)
      await esperar(900)
      await falar('guia.surge', 'guia')
      setFaixas(false)
      // antes da primeira escolha, a missão: a Dona Cida liga e conta o que aconteceu
      await cidaFala(CIDA_LIGA())
      await falar('guia.desafio', 'guia', true)

      // 9. a escolha: nas fotos ou nas próprias bancadas
      const [escolha] = (await escolher(DECISOES[0], [
        { ...CENA.oficina.alvoPrototipo, opcao: 'prototipo' },
        { ...CENA.oficina.alvoEscuta, opcao: 'pessoas' },
      ])) as Atividade[]
      ctx.checar()
      await esperar(650)
      setEscolha(null)
      setFaixas(true)
      const op = ESCOLHAS.find((e) => e.id === escolha)!
      await mover('oficina', escolha === 'prototipo' ? CENA.oficina.bancadaPrototipo : CENA.oficina.bancadaEscuta, 1100, 'cinema')
      await entrar(op.insert, CENA[op.insert].inicio)
      void opacidade(op.insert, 1, 420)
      void mover(op.insert, CENA[op.insert].fim, 6000, 'linear')
      if (op.insert === 'prototipo') { setLedAceso(true); som.tocar('bip') }
      await esperar(500)
      await falar(escolha === 'prototipo' ? 'guia.reacao.prototipo' : 'guia.reacao.pessoas', 'guia')
      await mostrarGanho(DECISOES[0], escolha, { oficina: [escolha] })

      // 10. o prédio: as próximas decisões e o resultado
      await esperar(300)
      progressoRef.current?.({ oficina: [escolha] })
      await percorrerPredio({ oficina: [escolha] }, op.insert)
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

  // título da aba acompanha a fase (leitor de tela e histórico do navegador)
  useEffect(() => {
    const antes = document.title
    document.title = resultado ? 'Seu resultado · Teste vocacional' : jornada ? 'O prédio · Teste vocacional' : 'A abertura · Teste vocacional'
    return () => { document.title = antes }
  }, [resultado, jornada])

  // ao recomeçar a rodada (pular a abertura, fazer de novo), câmeras e falas em andamento são
  // canceladas: não é erro
  useEffect(() => {
    const ignorar = (e: PromiseRejectionEvent) => { if (e.reason instanceof Cancelado) e.preventDefault() }
    window.addEventListener('unhandledrejection', ignorar)
    return () => window.removeEventListener('unhandledrejection', ignorar)
  }, [])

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

  /** Pula a abertura: recomeça a rodada direto na oficina. */
  function pularAbertura() {
    pularRef.current = true
    setNaAbertura(false)
    setFala(null); setAlvos([]); setLedAceso(false); setCida(null); setFaixas(true)
    som.tocar('whoosh')
    setPlanos([])
    cameras.current.clear()
    setRodada((r) => r + 1)
  }

  function rever() {
    retomarRef.current = null
    setResultado(null); setEscolha(null); setMarcadas([]); setConcluida(false); setAcesas([]); setJornada(false)
    setGuiaNaTela(false); setFala(null); setAlvos([]); setLedAceso(false)
    setSapo(null); setSapos([]); setCostas(false); setAvisoGrade(''); setMecanica(null); setAntena(false); setRelogio(null); setQuadroFinal(null)
    setRespostasVivas({}); setGanho(null); setCida(null); setAlarme(false); setSegurar(null); setInspecao(null); setPistas(null)
    som.alarmeParar()
    setPlanos([])
    cameras.current.clear()
    setRodada((r) => r + 1)
  }

  /**
   * Ponto de toque dentro da área visível: objetos perto da borda da arte ficam fora da tela no
   * celular (a arte cobre a tela e as laterais são cortadas); o anel encosta na borda, sem sumir.
   */
  function visivel(id: PlanoId, a: Alvo, m = 40) {
    const cam = cameras.current.get(id)
    if (!cam) return a
    const { caixa, tx, ty, z } = transformar(cam, ARTES[id], tela.current)
    // m: px de folga da borda (o anel tem 64 px)
    const x0 = (m - tx) / (caixa.w * z)
    const x1 = (tela.current.w - m - tx) / (caixa.w * z)
    const y0 = (m + 70 - ty) / (caixa.h * z)
    const y1 = (tela.current.h - m - ty) / (caixa.h * z)
    return { x: Math.min(x1, Math.max(x0, a.x)), y: Math.min(y1, Math.max(y0, a.y)) }
  }

  const legendaAvatar = fala?.quem === 'avatar' ? fala : null
  const balaoGuia = fala?.quem === 'guia' ? fala : null

  return (
    <main className="hq" data-faixas={faixas} data-reduzir={reduzir} data-grade={!!escolha && escolha.maximo > 1} data-alarme={alarme}>
      <h1 className="sr-only">Teste vocacional: {resultado ? 'resultado' : jornada ? 'o prédio' : 'abertura'}</h1>
      <div className="hq-palco" ref={palco}>
        {planos.map((id) => (
          <div key={id} className="hq-plano" data-plano={id} ref={registrar(id)}>
            <img src={ARTES[id].src} alt="" width={ARTES[id].w} height={ARTES[id].h} draggable={false} decoding="async" />
            {id === 'close' && piscada && <Piscada arte={piscada} />}
            {id === 'mapa' && <LuzesDoMapa acesas={acesas} src={ARTES['mapa-aceso'].src} respostas={respostasVivas} />}
            {id === 'prototipo' && CENA.prototipo.led && (
              <span className="hq-led" data-aceso={ledAceso} style={{ left: `${CENA.prototipo.led.x * 100}%`, top: `${CENA.prototipo.led.y * 100}%` }} />
            )}
            {alvos.filter((a) => a.plano === id).map((a) => (
              <button
                key={a.opcao ?? a.rotulo}
                type="button"
                className="hq-alvo"
                data-lado={a.opcao?.startsWith('pista:') ? 'baixo' : a.x > 0.6 ? 'esquerda' : 'direita'}
                data-visto={a.visto || undefined}
                style={(() => { const v = visivel(id, a); return { left: `${v.x * 100}%`, top: `${v.y * 100}%` } })()}
                aria-label={a.dica || a.rotulo}
                aria-hidden={escolha && !a.dica ? true : undefined}
                tabIndex={escolha && !a.dica ? -1 : undefined}
                onClick={() => aoTocarAlvo.current?.(a)}
              >
                <span className="hq-alvo-anel" aria-hidden="true" />
                {/* na escolha, as fotos já dizem o que é cada bancada: aqui só o anel */}
                {a.dica && <span className="hq-alvo-rotulo">{a.rotulo}{!a.opcao?.startsWith('pista:') && <ArrowRight size={16} aria-hidden="true" />}</span>}
              </button>
            ))}
            {sapo && sapo.plano === id && !sapos.includes(sapo.sala) && (
              <button
                type="button"
                className="hq-sapo"
                style={{ left: `${sapo.x * 100}%`, top: `${sapo.y * 100}%` }}
                aria-label="Um sapinho de capelo escondido"
                onClick={() => {
                  setSapos((l) => (l.includes(sapo.sala) ? l : [...l, sapo.sala]))
                  setSapoPulo((n) => n + 1)
                  som.tocar('pista')
                  vibrar('item')
                }}
              />
            )}
            {segurar && id.startsWith('sala:') && (
              <Segurar
                x={`${visivel(id, { ...segurar, plano: id, rotulo: '', dica: '' }, 58).x * 100}%`}
                y={`${visivel(id, { ...segurar, plano: id, rotulo: '', dica: '' }, 58).y * 100}%`}
                rotulo="Segure para desligar o alarme"
                aoTique={() => { som.tocar('carga'); vibrar('toque') }}
                aoConcluir={() => aoSegurarFim.current?.()}
              />
            )}
          </div>
        ))}
      </div>

      {/* o personagem entrando na sala: de costas, em primeiro plano (câmera por cima do ombro) */}
      <img className="hq-costas" data-em-cena={costas} src={`/jogo/personagens/${personagem}/costas.webp`} alt="" aria-hidden="true" draggable={false} />
      {sapoPulo > 0 && <span key={sapoPulo} className="hq-sapo-achou" role="status">Sapinho achado! {sapos.length} de 8</span>}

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

      {naAbertura && podePular && (
        <button type="button" className="hq-pular" onClick={pularAbertura}>
          Pular abertura <SkipForward size={16} aria-hidden="true" />
        </button>
      )}

      {/* guia: o orbe volta na oficina, com um balão de HQ */}
      {guiaNaTela && (
        <div className="hq-guia" data-falando={!!balaoGuia}>
          <div className="hq-guia-orbe">
            <Orbe estado={estadoOrbe} tamanho={68} paleta={cor} nivelGuia={() => audio.nivelGuia()} nivelMic={() => 0} />
          </div>
          {balaoGuia && (
            <p className="hq-balao" key={balaoGuia.texto} onClick={() => pularFala.current?.()}>
              <span className="sr-only">{nomeGuia}: </span>
              <TextoDito texto={balaoGuia.texto} ditas={ditas} />
            </p>
          )}
        </div>
      )}

      {/* legenda do personagem: caixa de narração de HQ */}
      {legendaAvatar && (
        <div className="hq-legenda" key={legendaAvatar.texto} onClick={() => pularFala.current?.()}>
          <span className="hq-legenda-nome">{nome}</span>
          <p>
            <TextoDito texto={legendaAvatar.texto} ditas={ditas} />
          </p>
        </div>
      )}
      <AvisoLeitor fala={fala} ditas={ditas} nome={fala?.quem === 'avatar' ? nome : nomeGuia} />

      {alvos.length === 1 && alvos[0].dica && <p className="hq-dica" key={alvos[0].dica}>{alvos[0].dica}</p>}

      {/* passagem entre salas: o batente atravessa a tela */}
      {batente > 0 && <div key={batente} className="hq-batente" aria-hidden="true" />}

      {/* ficha do personagem: selo no canto (retrato + nível); toque abre a ficha completa */}
      {guiaNaTela && !resultado && !(escolha && escolha.maximo > 1) && Object.keys(respostasVivas).length > 0 && (
        <SeloFicha personagem={personagem} nome={nome} ficha={fichaDe(respostasVivas)} pulso={pulsoFicha} aoAbrir={() => setFichaAberta(true)} />
      )}
      <FichaCompleta personagem={personagem} nome={nome} ficha={fichaDe(respostasVivas)} sapos={sapos.length} aberta={fichaAberta} aoFechar={() => setFichaAberta(false)} />

      {/* pistas do laboratório: contador e "já sei o que fazer" */}
      {pistas && (
        <div className="it-pistas">
          <span className="it-pistas-conta">{pistas.vistas} de {pistas.total} pistas</span>
          {pistas.vistas > 0 && <button type="button" className="it-pistas-pronto" onClick={() => aoPistasPronto.current?.()}>Já sei o que fazer</button>}
        </div>
      )}
      {inspecao && <Inspecao imagem={inspecao.imagem} titulo={inspecao.titulo} texto={inspecao.texto} aoVoltar={() => aoFecharInspecao.current?.()} />}
      {ganho && <Ganho ganho={ganho} personagem={personagem} aoPular={() => aoPularGanho.current?.()} />}
      {quadroFinal && (
        <QuadroFinal
          imagem={quadroFinal.imagem}
          legenda={quadroFinal.legenda}
          pingente={quadroFinal.pingente}
          personagem={quadroFinal.personagem}
          aoApertar={quadroFinal.pingente ? () => aoApertarFinal.current?.() : undefined}
        />
      )}
      {cida && <CidaFalando cida={cida} ditas={ditasCida} aoTocar={() => aoToqueCida.current?.()} />}

      {/* progresso: as salas do prédio que já acenderam */}
      {jornada && !resultado && !(escolha && escolha.maximo > 1) && (
        <ol className="hq-progresso" aria-label={`${acesas.length} de ${DECISOES.length - 1} salas acesas`}>
          {DECISOES.slice(0, 8).map((d) => <li key={d.id} data-acesa={acesas.includes(d.sala)} title={d.nomeSala} />)}
        </ol>
      )}

      {mecanica && (
        <Mecanica tipo={mecanica.tipo} titulo={mecanica.titulo} opcoes={mecanica.opcoes} aoEscolher={(id) => aoEscolherMecanica.current?.(id)} aoSom={(e) => som.tocar(e)} />
      )}
      {antena && <Antena aoConcluir={() => aoAntenaFim.current?.()} aoSom={(e) => som.tocar(e)} />}
      {relogio && (
        <div className="hq-relogio" role="timer" aria-label={`${relogio.resta} segundos até o SAMU chegar`}>
          <svg viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="37" r="32" strokeDasharray={201} strokeDashoffset={201 * (1 - relogio.resta / relogio.total)} /></svg>
          <b>{relogio.resta}</b>
          <small>SAMU chegando</small>
        </div>
      )}
      {escolha && (
        <Escolhas
          titulo={escolha.titulo}
          opcoes={escolha.opcoes}
          maximo={escolha.maximo}
          escolhidas={marcadas}
          concluida={concluida}
          aviso={avisoGrade}
          aoTocar={(id) => aoTocarOpcao.current?.(id)}
          aoConfirmar={() => aoConfirmar.current?.()}
        />
      )}

      {desbloqueio && <Desbloqueio aoDesbloquear={() => aoDesbloquear.current?.()} />}

      {resultado && (
        <Final respostas={resultado} personagem={personagem} nome={nome} aoRever={rever} aoSair={aoSair} som={som} mudo={mudo} aoAlternarSom={alternarSom} sapos={sapos.length} />
      )}
    </main>
  )
}

/**
 * Salas acesas no mapa do prédio: recortes da versão acesa sobre a apagada, sala por sala. Em cada
 * sala acesa fica o item que a pessoa escolheu ali (o prédio vira "o prédio dela"), num selo pequeno
 * no canto da sala para não cobrir a arte.
 */
function LuzesDoMapa({ acesas, src, respostas }: { acesas: string[]; src: string; respostas: Respostas }) {
  const salas = salasNoMapa() as Record<string, { x: number; y: number; w: number; h: number } | undefined>
  const LADO = 0.085 // largura do selo, em fração da largura do mapa (o mapa é 2:3)
  return (
    <>
      {acesas.map((id, k) => {
        const r = salas[id]
        const d = DECISOES.find((x) => x.sala === id)
        const escolha = d && respostas[d.id]?.[0]
        const item = d && escolha ? itemDa(d, escolha) : null
        if (!r || !item?.icone) return null
        return (
          <span
            key={`item-${id}`}
            className="hq-mapa-item"
            aria-hidden="true"
            // perto da coluna do meio (no celular, as bordas do mapa ficam fora da tela)
            style={{ left: `${(r.x + r.w / 2 > 0.5 && r.w < 0.6 ? r.x + 0.012 : r.x + r.w - LADO - 0.012) * 100}%`, top: `${(r.y + r.h - (LADO * 2) / 3 - 0.008) * 100}%`, width: `${LADO * 100}%`, '--k': k } as CSSProperties}
          >
            <img src={item.icone} alt="" draggable={false} />
          </span>
        )
      })}
      {acesas.map((id) => {
        const r = salas[id]
        if (!r) return null
        return (
          <span
            key={id}
            className="hq-mapa-luz"
            aria-hidden="true"
            style={{
              left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`,
              backgroundImage: `url(${src})`,
              backgroundSize: `${100 / r.w}% ${100 / r.h}%`,
              backgroundPosition: `${r.w < 1 ? (r.x / (1 - r.w)) * 100 : 0}% ${r.h < 1 ? (r.y / (1 - r.h)) * 100 : 0}%`,
            }}
          />
        )
      })}
    </>
  )
}

/** O trecho já dito (visível) e o resto (reserva o espaço do balão). Só isto re-renderiza a cada letra. */
function TextoDito({ texto, ditas }: { texto: string; ditas: Contador }) {
  const n = useContador(ditas)
  return (
    <>
      <span>{texto.slice(0, n)}</span>
      <span className="hq-invisivel" aria-hidden="true">{texto.slice(n)}</span>
    </>
  )
}

/** Leitor de tela: a fala inteira, quando termina de ser dita. */
function AvisoLeitor({ fala, ditas, nome }: { fala: FalaNaTela | null; ditas: Contador; nome: string }) {
  const n = useContador(ditas)
  return <p className="sr-only" aria-live="polite">{fala && n >= fala.texto.length ? `${nome}: ${fala.texto}` : ''}</p>
}

function CidaFalando({ cida, ditas, aoTocar }: { cida: { expressao: string; ligacao: boolean; imagem?: string; fala: { texto: string } }; ditas: Contador; aoTocar: () => void }) {
  const n = useContador(ditas)
  return <PainelCida expressao={cida.expressao} ligacao={cida.ligacao} imagem={cida.imagem} fala={{ texto: cida.fala.texto, n }} aoTocar={aoTocar} />
}
