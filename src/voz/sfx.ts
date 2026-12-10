/**
 * Efeitos sonoros com samples reais (gravados e masterizados), tocados pelo Web Audio:
 *  - pré-carrega e decodifica tudo antes (dá para fazer antes do toque do usuário),
 *  - toca com latência zero, volume, variação de afinação e atraso agendado,
 *  - alterna variações (round-robin) para sons repetidos não soarem robóticos,
 *  - passa por um compressor mestre suave para manter a consistência de volume.
 * O catálogo (quais arquivos) fica em `sons.ts`.
 */
import { audio } from './audio'
import { SONS, type NomeSom } from './sons'

type Opcoes = {
  volume?: number
  /** Velocidade/afinação: 1 = original. */
  taxa?: number
  /** Variação aleatória de afinação (ex.: 0.04 = ±4%). */
  variacao?: number
  /** Atraso em segundos (agendado no relógio do áudio, preciso). */
  atraso?: number
}

export type Tocando = { parar: (fadeMs?: number) => void }

class Sfx {
  private buffers = new Map<NomeSom, AudioBuffer[]>()
  private proxima = new Map<NomeSom, number>()
  private mestre: GainNode | null = null
  private carregando: Promise<void> | null = null

  private saida(ctx: AudioContext) {
    if (!this.mestre) {
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -14
      comp.knee.value = 12
      comp.ratio.value = 3
      comp.attack.value = 0.004
      comp.release.value = 0.18
      this.mestre = ctx.createGain()
      this.mestre.gain.value = 0.9
      this.mestre.connect(comp).connect(ctx.destination)
    }
    return this.mestre
  }

  /** Baixa e decodifica todos os sons (ou só os listados). Pode ser chamado antes do primeiro toque. */
  precarregar(nomes: NomeSom[] = Object.keys(SONS) as NomeSom[]) {
    if (this.carregando) return this.carregando
    const ctx = audio.contexto ?? audio.destravar()
    if (!ctx) return Promise.resolve()
    this.carregando = Promise.all(
      nomes.map(async (nome) => {
        const arquivos = SONS[nome].arquivos
        const lista = await Promise.all(
          arquivos.map((url) =>
            fetch(url)
              .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url))))
              .then((b) => ctx.decodeAudioData(b))
              .catch(() => null),
          ),
        )
        const ok = lista.filter((b): b is AudioBuffer => !!b)
        if (ok.length) this.buffers.set(nome, ok)
      }),
    ).then(() => undefined)
    return this.carregando
  }

  tem(nome: NomeSom) {
    return this.buffers.has(nome)
  }

  tocar(nome: NomeSom, o: Opcoes = {}): Tocando | null {
    const lista = this.buffers.get(nome)
    if (!lista) return null
    const ctx = audio.destravar()
    if (!ctx) return null
    const i = this.proxima.get(nome) ?? 0
    this.proxima.set(nome, (i + 1) % lista.length)

    const fonte = ctx.createBufferSource()
    fonte.buffer = lista[i]
    const variacao = o.variacao ?? SONS[nome].variacao ?? 0
    fonte.playbackRate.value = (o.taxa ?? 1) * (1 + (Math.random() * 2 - 1) * variacao)
    const g = ctx.createGain()
    g.gain.value = (o.volume ?? 1) * SONS[nome].volume
    fonte.connect(g).connect(this.saida(ctx))
    const quando = ctx.currentTime + (o.atraso ?? 0)
    fonte.start(quando)
    return {
      parar: (fadeMs = 30) => {
        const t = ctx.currentTime
        g.gain.cancelScheduledValues(t)
        g.gain.setValueAtTime(g.gain.value, t)
        g.gain.linearRampToValueAtTime(0, t + fadeMs / 1000)
        fonte.stop(t + fadeMs / 1000 + 0.01)
      },
    }
  }
}

export const sfx = new Sfx()
