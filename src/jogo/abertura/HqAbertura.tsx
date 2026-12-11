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
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { ArrowRight, Volume2, VolumeX } from 'lucide-react'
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
import { artesDe, CENA, NOMES, objetosDa, piscadaDe, salasNoMapa, type Alvo, type PlanoId, type SalaDaJornada } from './cenas'
import { type ChaveFalaAbertura } from './falas'
import { ditosAte, manifesto, prepararFala } from './falasGravadas'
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
  aoResultado?: (r: Respostas) => void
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

type FalaNaTela = { quem: 'avatar' | 'guia'; texto: string; n: number }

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
  const [alvos, setAlvos] = useState<Alvo[]>([])
  const [guiaNaTela, setGuiaNaTela] = useState(false)
  const [estadoOrbe, setEstadoOrbe] = useState<EstadoOrbe>('ocioso')
  // escolha em andamento: cartões com fotos + objetos tocáveis na arte
  const [escolha, setEscolha] = useState<{ titulo: string; opcoes: OpcaoCartao[]; maximo: number } | null>(null)
  const [marcadas, setMarcadas] = useState<string[]>([])
  const [concluida, setConcluida] = useState(false)
  // salas acesas (progresso e mapa), passagem pelo batente, resultado
  const [acesas, setAcesas] = useState<string[]>([])
  const [jornada, setJornada] = useState(false)
  const [batente, setBatente] = useState(0)
  const [resultado, setResultado] = useState<Respostas | null>(null)
  const [faixas, setFaixas] = useState(true)
  const [ledAceso, setLedAceso] = useState(false)
  const [rodada, setRodada] = useState(0)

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
      setFala({ quem, texto: f.legenda, n: 0 })
      if (quem === 'guia') setEstadoOrbe('falando')
      som.abaixar(true)
      const atualizar = (ms: number) => {
        if (!ctx.vivo()) return
        const n = ditosAte(f.tempos, ms)
        setFala((x) => (x && x.n !== n ? { ...x, n } : x))
      }
      let tocou = false
      if (f.url && audioSuportado && !mudoRef.current && audio.contexto?.state === 'running') {
        tocou = await audio.tocar(f.url, (_p, ms) => atualizar(ms))
      }
      if (!tocou) {
        // sem som: mesmo relógio, em silêncio (legenda no ritmo da voz gravada)
        await tempo(f.duracao, (t) => { audio.simulado = t < 1 ? 0.35 + 0.25 * Math.sin(t * 60) : 0; atualizar(t * f.duracao) }, true)
        audio.simulado = 0
      }
      ctx.checar()
      setFala((x) => (x ? { ...x, n: x.texto.length } : x))
      som.abaixar(false)
      if (quem === 'guia') setEstadoOrbe('ocioso')
      if (manter) return
      await esperar(quem === 'avatar' ? 650 : 450)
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
    const escolher = (d: Decisao, objetos: Alvo[]) => new Promise<string[]>((ok) => {
      const maximo = d.escolhas ?? 1
      let marcadasAgora: string[] = []
      const concluir = (ids: string[]) => {
        aoTocarOpcao.current = null
        aoTocarAlvo.current = null
        aoConfirmar.current = null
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
      setEscolha({ titulo: d.titulo ?? d.pergunta, opcoes: cartoes(d), maximo })
      setAlvos(objetos)
      aoTocarAlvo.current = (a) => { if (a.opcao) concluir([a.opcao]) }
      aoTocarOpcao.current = (id) => {
        if (maximo === 1) { concluir([id]); return }
        som.tocar('toque')
        marcadasAgora = marcadasAgora.includes(id) ? marcadasAgora.filter((x) => x !== id) : [...marcadasAgora, id].slice(-maximo)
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

    /** As decisões 2 a 9 e o resultado. */
    async function percorrerPredio(respostas: Respostas, saida: PlanoId | null) {
      const mapa = salasNoMapa()
      baixar('mapa'); baixar('mapa-aceso')
      const pendentes = DECISOES.slice(1, 8).filter((d) => !respostas[d.id]?.length)
      const primeira = (pendentes[0] ?? DECISOES[1]).sala as SalaDaJornada
      baixar(`sala:${primeira}`); baixar(`acesa:${primeira}`); baixarFotos(pendentes[0])
      setJornada(true)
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
        const apresentacao = falar('guia.predio', 'guia')
        await mover('mapa', { x: 0.5, y: 0.5, z: 1 }, 3400, 'cinema')
        await apresentacao
      } else {
        // retomada: o prédio aparece do escuro com as salas já acesas, e a câmera segue para a próxima
        void som.ambiente('interior', 1.4)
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
        if (atual === 'mapa') {
          // mergulho no mapa até a sala
          som.tocar('whoosh')
          const ida = mover('mapa', { ...centro(mapa[sala]), z: 3.2 }, 1150, 'entrada')
          await esperar(reduzir ? 0 : 680)
          await entrar(abandonada, { ...chegada, z: 1.4 })
          void opacidade(abandonada, 1, 470)
          await ida
          sair('mapa')
          await mover(abandonada, chegada, 1200, 'suave')
        } else {
          await passagem(atual, abandonada, chegada, { ...(cameras.current.get(atual) ?? chegada), x: 0.86, z: 1.7 })
        }
        som.intensidade(0.35 + 0.05 * DECISOES.indexOf(d))
        setFaixas(false)
        await falar(`d.${d.id}.pergunta`, 'guia', true)

        const objetos = objetosDa(sala, d.opcoes.map((o) => o.id))
        const [id] = await escolher(d, d.opcoes.map((o) => ({ plano: abandonada, ...objetos[o.id], rotulo: o.rotulo, dica: '', opcao: o.id })))
        respostas[d.id] = [id]
        progressoRef.current?.({ ...respostas })
        await esperar(550)
        setEscolha(null)
        setFaixas(true)
        // a sala acende: mesma composição, luz e vida; a câmera vai até o objeto escolhido
        const foco = { ...objetos[id], z: 1.3 }
        await entrar(acesa, cameras.current.get(abandonada) ?? chegada)
        som.tocar('luz')
        void mover(abandonada, foco, 1700, 'cinema')
        void mover(acesa, foco, 1700, 'cinema')
        await opacidade(acesa, 1, 950)
        sair(abandonada)
        setAcesas((a) => [...a, sala])
        await falar(`o.${id}.reacao`, 'guia')
        atual = acesa
      }

      // o prédio inteiro aceso
      await entrar('mapa', { x: 0.5, y: 0.5, z: 1.5 })
      som.tocar('revelar')
      som.intensidade(0.8)
      void opacidade(atual, 0, 700)
      await opacidade('mapa', 1, 700)
      sair(atual)
      await mover('mapa', { x: 0.5, y: 0.5, z: 1 }, 2200, 'cinema')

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
      await falar('guia.resultado', 'guia')
      setFaixas(false)
      som.intensidade(0.3)
      await escurecer(0.55, 900)
      setResultado({ ...respostas })
      resultadoRef.current?.({ ...respostas })
    }

    async function roteiro() {
      void som.precarregar()
      // deixa as falas e os quadros prontos para não haver espera no meio da cena
      // só a abertura agora; as salas do prédio são baixadas uma à frente, durante a jornada
      for (const id of Object.keys(ARTES) as PlanoId[]) if (!/^(sala:|acesa:|mapa|terraco-noite|predio-aceso)/.test(id)) baixar(id)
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

      // 5. a escada: a luz lá em cima
      await falar('avatar.escada', 'avatar')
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
      await falar('avatar.oficina', 'avatar')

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
    retomarRef.current = null
    setResultado(null); setEscolha(null); setMarcadas([]); setConcluida(false); setAcesas([]); setJornada(false)
    setGuiaNaTela(false); setFala(null); setAlvos([]); setLedAceso(false)
    setPlanos([])
    cameras.current.clear()
    setRodada((r) => r + 1)
  }

  /**
   * Ponto de toque dentro da área visível: objetos perto da borda da arte ficam fora da tela no
   * celular (a arte cobre a tela e as laterais são cortadas); o anel encosta na borda, sem sumir.
   */
  function visivel(id: PlanoId, a: Alvo) {
    const cam = cameras.current.get(id)
    if (!cam) return a
    const { caixa, tx, ty, z } = transformar(cam, ARTES[id], tela.current)
    const m = 40 // px de folga da borda (o anel tem 64 px)
    const x0 = (m - tx) / (caixa.w * z)
    const x1 = (tela.current.w - m - tx) / (caixa.w * z)
    const y0 = (m + 70 - ty) / (caixa.h * z)
    const y1 = (tela.current.h - m - ty) / (caixa.h * z)
    return { x: Math.min(x1, Math.max(x0, a.x)), y: Math.min(y1, Math.max(y0, a.y)) }
  }

  const legendaAvatar = fala?.quem === 'avatar' ? fala : null
  const balaoGuia = fala?.quem === 'guia' ? fala : null

  return (
    <main className="hq" data-faixas={faixas} data-reduzir={reduzir} data-grade={!!escolha && escolha.maximo > 1}>
      <h1 className="sr-only">Teste vocacional: abertura</h1>
      <div className="hq-palco" ref={palco}>
        {planos.map((id) => (
          <div key={id} className="hq-plano" data-plano={id} ref={registrar(id)}>
            <img src={ARTES[id].src} alt="" width={ARTES[id].w} height={ARTES[id].h} draggable={false} decoding="async" />
            {id === 'close' && piscada && <Piscada arte={piscada} />}
            {id === 'mapa' && <LuzesDoMapa acesas={acesas} src={ARTES['mapa-aceso'].src} />}
            {id === 'prototipo' && CENA.prototipo.led && (
              <span className="hq-led" data-aceso={ledAceso} style={{ left: `${CENA.prototipo.led.x * 100}%`, top: `${CENA.prototipo.led.y * 100}%` }} />
            )}
            {alvos.filter((a) => a.plano === id).map((a) => (
              <button
                key={a.opcao ?? a.rotulo}
                type="button"
                className="hq-alvo"
                data-lado={a.x > 0.6 ? 'esquerda' : 'direita'}
                style={(() => { const v = visivel(id, a); return { left: `${v.x * 100}%`, top: `${v.y * 100}%` } })()}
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

      {/* legenda do personagem: caixa de narração de HQ */}
      {legendaAvatar && (
        <div className="hq-legenda" key={legendaAvatar.texto}>
          <span className="hq-legenda-nome">{nome}</span>
          <p>
            <span>{legendaAvatar.texto.slice(0, legendaAvatar.n)}</span>
            <span className="hq-invisivel" aria-hidden="true">{legendaAvatar.texto.slice(legendaAvatar.n)}</span>
          </p>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{fala && fala.n >= fala.texto.length ? `${fala.quem === 'avatar' ? nome : nomeGuia}: ${fala.texto}` : ''}</p>

      {alvos.length === 1 && alvos[0].dica && <p className="hq-dica" key={alvos[0].dica}>{alvos[0].dica}</p>}

      {/* passagem entre salas: o batente atravessa a tela */}
      {batente > 0 && <div key={batente} className="hq-batente" aria-hidden="true" />}

      {/* progresso: as salas do prédio que já acenderam */}
      {jornada && !resultado && !(escolha && escolha.maximo > 1) && (
        <ol className="hq-progresso" aria-label={`${acesas.length} de ${DECISOES.length - 1} salas acesas`}>
          {DECISOES.slice(0, 8).map((d) => <li key={d.id} data-acesa={acesas.includes(d.sala)} title={d.nomeSala} />)}
        </ol>
      )}

      {escolha && (
        <Escolhas
          titulo={escolha.titulo}
          opcoes={escolha.opcoes}
          maximo={escolha.maximo}
          escolhidas={marcadas}
          concluida={concluida}
          aoTocar={(id) => aoTocarOpcao.current?.(id)}
          aoConfirmar={() => aoConfirmar.current?.()}
        />
      )}

      {resultado && (
        <Final respostas={resultado} personagem={personagem} nome={nome} aoRever={rever} aoSair={aoSair} som={som} mudo={mudo} aoAlternarSom={alternarSom} />
      )}
    </main>
  )
}

/** Salas acesas no mapa do prédio: recortes da versão acesa sobre a apagada, sala por sala. */
function LuzesDoMapa({ acesas, src }: { acesas: string[]; src: string }) {
  const salas = salasNoMapa() as Record<string, { x: number; y: number; w: number; h: number } | undefined>
  return (
    <>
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
