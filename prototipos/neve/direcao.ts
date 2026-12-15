// The most recent press takes the edge. Lifting one thumb gives control back
// to the other, even with a keyboard and two touch points used together.
export class Direcao {
  private ativos = new Map<string, -1 | 1>()
  private pulso = 0
  private lado: -1 | 1 = 1

  get eixo() {
    let value = 0
    for (const side of this.ativos.values()) value = side
    return value || (this.pulso > 0 ? this.lado : 0)
  }

  get segurando() { return this.ativos.size > 0 }

  pressionar(id: string, lado: -1 | 1) {
    this.pulso = .065
    this.lado = lado
    this.ativos.set(id, lado)
  }

  soltar(id: string, cancelado: boolean) {
    if (!this.ativos.delete(id)) return false
    // Even a tap between two frames produces a small, predictable carve.
    if (this.segurando || cancelado) this.pulso = 0
    return true
  }

  passo(dt: number) { this.pulso = Math.max(0, this.pulso - dt) }

  limpar() {
    this.ativos.clear()
    this.pulso = 0
  }
}
