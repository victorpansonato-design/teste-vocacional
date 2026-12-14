import { clamp, gems, smooth } from './run.ts'

export type Etapa = 'direita' | 'soltar' | 'coroas' | 'esquerda' | 'livre'

// The lesson observes actual controls at 120 Hz, even when the physics clock
// has stopped. Each prompt has a finite travel budget, never a timeout.
export class Treino {
  etapa: Etapa = 'direita'
  taxa = 0.6
  private tempo = 0
  private acerto = 0
  private inicio = this.taxa
  private soltou = false
  private guiado = true
  private fim = 0
  private impulso = 0

  get ativo() { return this.etapa !== 'livre' }
  get esperando() { return this.ativo && this.etapa !== 'coroas' }
  get progresso() { return clamp(this.acerto / 0.1) }

  dica(s: number, turbo: boolean) {
    if (this.etapa === 'coroas' && s > 45) return ''
    if (this.ativo) return this.etapa
    if (!this.guiado) return ''
    if (s < this.fim + 32) return turbo ? 'turbo' : 'boa'
    if (s >= 174 && s < 222) return 'salto'
    return ''
  }

  dispensar() {
    this.guiado = false
    this.etapa = 'livre'
    this.taxa = 1
  }

  // Only actual pointerup/keyup or deliberate recentring counts.
  // Pausing, blur, lost capture and pointercancel are not gestures.
  soltar(eixo = 0) {
    if (this.etapa === 'soltar') this.soltou = true
    else if (this.esperando && eixo * (this.etapa === 'direita' ? 1 : -1) >= .64)
      this.impulso = eixo
  }

  interromper() {
    this.acerto = 0
    this.soltou = false
    this.impulso = 0
  }

  private mudar(etapa: Etapa) {
    this.etapa = etapa
    this.inicio = this.taxa
    this.tempo = 0
    this.interromper()
  }

  passo(dt: number, s: number, eixo: number, gesto: boolean) {
    if (!this.guiado) return -1
    // Crown six bends left. Keep the previous five reachable before braking.
    if (this.etapa === 'coroas' && s >= gems[4].s + 1) this.mudar('esquerda')
    this.tempo += dt
    if (!this.esperando) {
      this.taxa = this.inicio + (1 - this.inicio) * smooth(this.tempo, 0, 0.32)
      return -1
    }

    // A short coast lets the board respond to the first turn before release.
    const soltar = this.etapa === 'soltar'
    const base = soltar ? 0.46 : this.inicio
    this.taxa = base * (1 - smooth(this.tempo, 0, soltar ? 0.86 : 0.66))
    const sentido = this.etapa === 'direita' ? 1 : -1
    const correto = gesto && (soltar ? Math.abs(eixo) < 0.09 : eixo * sentido >= 0.32)
    this.acerto = correto ? this.acerto + dt : 0
    if (!this.soltou && !this.impulso && this.acerto < 0.1 - 1e-9) return -1
    if (this.etapa === 'direita') {
      const rapido = !!this.impulso
      this.mudar('soltar')
      if (rapido) this.soltar()
      return 0
    }
    if (soltar) {
      this.mudar('coroas')
      return 1
    }
    this.fim = s
    this.mudar('livre')
    return 2
  }

  // The rider can shift her weight while the scenery is still. This same edge
  // is picked up by Run.tick on resumption, with no change to track position.
  inclinar(dt: number, eixo: number, borda: number) {
    if (!this.esperando) return borda
    const alvo = this.impulso || eixo
    const ganho = this.impulso ? 0.62 : 1 - Math.exp(-dt * (1 - this.taxa) * 15)
    return borda + (alvo - borda) * ganho
  }
}
