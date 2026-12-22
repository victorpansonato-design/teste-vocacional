/**
 * O som do teste rápido: instrumentos gravados (marimba, harpa, bumbo, tímpano, prato), todos na
 * tonalidade da música de fundo. A exceção é o toque macio da seleção de personagem do jogo, que se
 * intercala com a marimba nas escolhas para elas não soarem todas iguais. Arquivos e fontes: scripts/preparar-sons-uni.py.
 *
 * Tem os mesmos gestos do motor antigo (`impacto`, `riser`, `slam`, `whoosh`), para a vinheta de abertura
 * tocar com estes sons sem mudar o ritmo dela.
 */
import { audio } from '@/voz/audio'

const PASTA = '/jogo/uni/som/'
const ARQUIVOS = {
  'tecla-1': 'wav', 'tecla-2': 'wav', 'tecla-3': 'wav',
  selecao: 'mp3', confirma: 'mp3', volta: 'mp3', fotos: 'mp3', passa: 'mp3', transicao: 'mp3', pouso: 'mp3', subida: 'mp3',
  'batida-1': 'mp3', 'batida-2': 'mp3', 'golpe-1': 'mp3', 'golpe-2': 'mp3', inicio: 'mp3', revelar: 'mp3', sucesso: 'mp3',
} as const
export type Som = keyof typeof ARQUIVOS

/** Volume de cada som na mistura: o que toca muitas vezes fica bem atrás do que marca um momento. */
const GANHO: Record<Som, number> = {
  'tecla-1': 0.1, 'tecla-2': 0.1, 'tecla-3': 0.1,
  selecao: 0.42, confirma: 0.5, volta: 0.32, fotos: 0.16, passa: 0.26, transicao: 0.5, pouso: 0.3, subida: 0.42,
  'batida-1': 0.5, 'batida-2': 0.5, 'golpe-1': 0.85, 'golpe-2': 0.75, inicio: 0.55, revelar: 0.5, sucesso: 0.6,
}
const MUSICA = '/jogo/som/predio-exploracao.mp3'
const GANHO_MUSICA = 0.34
/** Onde o prato chega ao auge dentro do arquivo (s): o corte da vinheta cai exatamente ali. */
const AUGE_DA_SUBIDA = 1.5

/** Volume do toque macio, nivelado com o da marimba. */
const PICO_ESCOLHA = 0.26
const PICO_CONFIRMA = 0.28

/** Os gestos que a vinheta de abertura usa. */
export type SomVinheta = Pick<typeof audio, 'destravar' | 'riser' | 'pararRiser' | 'impacto' | 'slam' | 'whoosh'> & { inicio?: () => void }

function criar() {
  const buffers = new Map<Som, AudioBuffer>()
  let pedido = false
  let geral: GainNode | null = null
  let mudo = false
  let trilha: { fonte: AudioBufferSourceNode; volume: GainNode } | null = null
  let querMusica = false
  let subida: { fonte: AudioBufferSourceNode; volume: GainNode } | null = null
  let vez = 0
  /** Qual timbre fez a última escolha: o do jogo ou a marimba. */
  let doJogo = false

  /** A saída comum: um limitador segura a soma dos golpes, para nunca estourar no celular. */
  function saida() {
    const ctx = audio.contexto
    if (!ctx) return null
    if (!geral) {
      const limite = ctx.createDynamicsCompressor()
      limite.threshold.value = -8
      limite.ratio.value = 12
      limite.attack.value = 0.002
      limite.release.value = 0.16
      geral = ctx.createGain()
      geral.gain.value = mudo ? 0 : 1
      geral.connect(limite).connect(ctx.destination)
    }
    return { ctx, geral }
  }

  function ligar(b: AudioBuffer, ganho: number, { tom = 1, atraso = 0, inicio = 0 } = {}) {
    const s = saida()
    if (!s || s.ctx.state === 'closed') return null
    const fonte = s.ctx.createBufferSource()
    const volume = s.ctx.createGain()
    fonte.buffer = b
    fonte.playbackRate.value = tom
    volume.gain.value = ganho
    fonte.connect(volume).connect(s.geral)
    fonte.start(s.ctx.currentTime + atraso, inicio)
    fonte.onended = () => volume.disconnect()
    return { fonte, volume }
  }

  function tocar(som: Som, o: { ganho?: number; tom?: number; atraso?: number } = {}) {
    const b = buffers.get(som)
    // sem toque ainda (iPhone) ou sem o arquivo: a tela segue sem som, nunca atrasada
    if (!b || mudo || audio.contexto?.state !== 'running') return
    ligar(b, GANHO[som] * (o.ganho ?? 1), o)
  }

  /** O teclado macio da seleção de personagem do jogo (src/jogo/som.ts): nota [Hz], entrada e duração em segundos. */
  function macio(notas: [hz: number, entrada: number, dura: number][], pico: number) {
    const s = saida()
    if (!s || mudo || s.ctx.state !== 'running') return
    const t0 = s.ctx.currentTime + 0.012
    for (const [hz, entrada, dura] of notas) {
      for (const [f, p, d, ataque] of [[hz, pico, dura, 0.022], [hz * 2.006, pico * 0.22, dura * 0.45, 0.008]]) {
        const onda = s.ctx.createOscillator()
        const volume = s.ctx.createGain()
        const quando = t0 + entrada
        onda.frequency.value = f
        volume.gain.setValueAtTime(0, quando)
        volume.gain.linearRampToValueAtTime(p, quando + ataque)
        volume.gain.exponentialRampToValueAtTime(0.0001, quando + d)
        onda.connect(volume).connect(s.geral)
        onda.onended = () => volume.disconnect()
        onda.start(quando)
        onda.stop(quando + d)
      }
    }
  }

  const som = {
    /** Baixa e decodifica tudo (cerca de 300 KB), para nenhum som sair atrasado. */
    preparar() {
      if (pedido) return
      pedido = true
      for (const nome of Object.keys(ARQUIVOS) as Som[]) void audio.carregar(`${PASTA}${nome}.${ARQUIVOS[nome]}`).then((b) => { if (b) buffers.set(nome, b) })
      void audio.preCarregar(MUSICA)
    },
    tocar,
    /** Escolher: um toque com o som do jogo, o seguinte com a marimba. */
    escolher() {
      doJogo = !doJogo
      if (doJogo) macio([[659.26, 0, 0.19]], PICO_ESCOLHA)
      else tocar('selecao')
    },
    /** Confirmar responde com o timbre que a escolha não usou. */
    confirmar() {
      if (doJogo) tocar('confirma')
      else macio([[493.88, 0, 0.25], [659.26, 0.07, 0.37]], PICO_CONFIRMA)
    },
    /** Uma letra da pergunta sendo escrita. */
    tecla() {
      tocar(`tecla-${(vez++ % 3) + 1}` as Som, { tom: 0.94 + Math.random() * 0.12, ganho: 0.8 + Math.random() * 0.3 })
    },
    musica(sim: boolean) {
      querMusica = sim
      const ctx = audio.contexto
      if (!sim) {
        if (!trilha || !ctx) return
        const { fonte, volume } = trilha
        trilha = null
        volume.gain.cancelScheduledValues(ctx.currentTime)
        volume.gain.setTargetAtTime(0, ctx.currentTime, 0.22)
        fonte.stop(ctx.currentTime + 1.2)
        return
      }
      if (trilha) return
      void audio.carregar(MUSICA).then((b) => {
        if (!b || !querMusica || trilha || !audio.contexto) return
        trilha = ligar(b, 0)
        if (!trilha) return
        trilha.fonte.loop = true
        trilha.volume.gain.setTargetAtTime(GANHO_MUSICA, audio.contexto.currentTime, 0.7)
      })
    },
    mutar(sim: boolean) {
      mudo = sim
      if (geral && audio.contexto) geral.gain.setTargetAtTime(sim ? 0 : 1, audio.contexto.currentTime, 0.02)
    },

    // ── os gestos da vinheta ──
    destravar: () => audio.destravar(),
    inicio: () => tocar('inicio'),
    impacto(forca = 0.5, tom = 1) {
      tocar(vez++ % 2 ? 'batida-1' : 'batida-2', { ganho: 0.75 + forca * 0.4, tom: 1 + (tom - 1) * 0.5 })
    },
    riser(dur: number) {
      const b = buffers.get('subida')
      if (!b || mudo || audio.contexto?.state !== 'running') return
      som.pararRiser()
      subida = ligar(b, GANHO.subida, { inicio: Math.max(0, AUGE_DA_SUBIDA - dur), atraso: Math.max(0, dur - AUGE_DA_SUBIDA) })
    },
    pararRiser() {
      const ctx = audio.contexto
      if (!subida || !ctx) return
      subida.volume.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
      subida.fonte.stop(ctx.currentTime + 0.1)
      subida = null
    },
    slam: (tom = 1) => tocar(tom > 1.1 ? 'golpe-2' : 'golpe-1'),
    whoosh: () => tocar('transicao'),

    /** Os momentos do resultado (Wrapped). */
    resultado(e: 'toque' | 'revelar' | 'escolha') {
      tocar(e === 'toque' ? 'pouso' : e === 'revelar' ? 'revelar' : 'selecao')
    },
  }
  return som
}

export const somUni = criar()
