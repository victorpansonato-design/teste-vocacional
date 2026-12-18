import { gems, smooth } from './run.ts'

export type Etapa = 'direita' | 'soltar' | 'coroas' | 'esquerda' | 'livre'

// O treino acompanha as curvas reais. Cada gesto tem uma janela de ensino,
// mas deixar a dica passar nunca bloqueia a pista nem registra um acerto.
const ultimaDireita = gems[2].s
const curvaEsquerda = gems[4].s + 1
const fimTreino = gems[7].s

export class Treino {
  etapa: Etapa = 'direita'
  taxa = 0.48
  private acerto = 0
  private soltou = false
  private impulso = false
  private guiado = true
  private fim = 0
  private acertouCurva = false

  get ativo() { return this.etapa !== 'livre' }

  dica(s: number, turbo: boolean) {
    if (!this.guiado) return ''
    if (this.ativo) return this.etapa
    if (this.acertouCurva && s < this.fim + 32) return turbo ? 'turbo' : 'boa'
    if (s >= 174 && s < 222) return 'salto'
    return ''
  }

  dispensar() {
    this.guiado = false
    this.mudar('livre')
    this.taxa = 1
  }

  soltar(eixo = 0) {
    if (this.etapa === 'soltar') this.soltou = true
    else if (this.etapa === 'direita' || this.etapa === 'esquerda')
      this.impulso = eixo * (this.etapa === 'direita' ? 1 : -1) >= 0.64
  }

  interromper() {
    this.acerto = 0
    this.soltou = false
    this.impulso = false
  }

  private mudar(etapa: Etapa) {
    this.etapa = etapa
    this.interromper()
  }

  passo(dt: number, s: number, eixo: number, gesto: boolean) {
    if (!this.guiado) return -1
    // Aceleração contínua, inclusive quando ninguém toca nos controles.
    this.taxa = 0.48 + 0.14 * smooth(s, 0, curvaEsquerda) + 0.38 * smooth(s, curvaEsquerda, fimTreino + 15)
    if (!this.ativo) return -1
    if (s >= fimTreino) {
      this.mudar('livre')
      return -1
    }
    if (s >= curvaEsquerda && this.etapa !== 'esquerda') this.mudar('esquerda')
    else if (s >= ultimaDireita && this.etapa === 'direita') this.mudar('coroas')
    if (this.etapa === 'coroas') return -1
    if (this.etapa === 'soltar') {
      if (!this.soltou) return -1
      this.mudar('coroas')
      return 1
    }
    const sentido = this.etapa === 'direita' ? 1 : -1
    this.acerto = gesto && eixo * sentido >= 0.32 ? this.acerto + dt : 0
    if (!this.impulso && this.acerto < 0.1 - 1e-9) return -1
    if (this.etapa === 'direita') {
      const rapido = this.impulso
      this.mudar('soltar')
      if (rapido) this.soltar()
      return 0
    }
    this.fim = s
    this.acertouCurva = true
    this.mudar('livre')
    return 2
  }
}
