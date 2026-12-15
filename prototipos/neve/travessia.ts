import { Run, clamp, handling, instante, peakTime, smooth } from './run.ts'

// Companion index by airborne choice. The original answer stays untouched.
const parceiros = [[0,1,2],[0,2,1],[2,1,0]]
// Decision cues stay on the cue clock. After the landing they are authored in
// metres (472, 462 and 488 m), midway along the longer run-out.
export const pistas = [
  { nome: 'Vila das Luzes', marcos: [peakTime, instante(472, true)], inicio: 0, cor: '#ffca0a' },
  { nome: 'Gruta de Cristal', marcos: [6.1, peakTime, instante(462, true)], inicio: 2, cor: '#74fff8' },
  { nome: 'Porto das Estrelas', marcos: [5.3, peakTime, instante(488)], inicio: 5, cor: '#ff94e7' },
] as const

// A single source for collisions, signposting and the visible meshes. The
// outside of each obstacle leaves a clear lane along the line of crowns.
// Courses 1 and 2 open with 35 m free of hazards after the change of course.
// Past 410 m each course gains new challenges on the extended run-out, kept
// clear of the decision cues, the arches and the finish assist.
export const desafios = [
  [
    { s: 154, x: -0.6, raio: 1.63, tipo: 'cavalete', dica: 'Desvie pela direita' },
    { s: 327, x: -2.6, raio: 1.08, tipo: 'trenó', dica: 'Desvie do trenó' },
    { s: 433, x: 3.2, raio: 2.05, tipo: 'arco', dica: 'Mire no anel dourado' },
    { s: 510, x: 0.4, raio: 1.52, tipo: 'bola', dica: 'Desvie do globo' },
    { s: 567, x: -0.4, raio: 1.63, tipo: 'cavalete', dica: 'Desvie dos foguetes' },
  ],
  [
    { s: 54, x: 0.7, raio: 1.7, tipo: 'quartzo', dica: 'Contorne o cristal' },
    { s: 177, x: 0, raio: 1.52, tipo: 'bola', dica: 'Cuidado com a neve' },
    { s: 312, x: 0.45, raio: 1.67, tipo: 'fenda', dica: 'Contorne a fenda' },
    { s: 397, x: 3.2, raio: 2.05, tipo: 'arco', dica: 'Atravesse o anel' },
    { s: 519, x: -0.2, raio: 1.7, tipo: 'quartzo', dica: 'Contorne a geoda' },
    { s: 585, x: -3.1, raio: 2.05, tipo: 'estrela', dica: 'Passe pelo floco' },
  ],
  [
    { s: 37, x: 2.4, raio: 2, tipo: 'cometa', dica: 'Mire no arco rosa' },
    { s: 145, x: -0.6, raio: 1.45, tipo: 'rover', dica: 'Passe pelo robô' },
    { s: 190, x: 0.3, raio: 1.3, tipo: 'meteoro', dica: 'Meteorito na pista' },
    { s: 349, x: 0, raio: 1.35, tipo: 'satélite', dica: 'Desvie do satélite' },
    { s: 410, x: -3.1, raio: 2.1, tipo: 'estrela', dica: 'Pegue a estrela' },
    { s: 519, x: 0.6, raio: 1.45, tipo: 'rover', dica: 'Desvie da nave' },
    { s: 572, x: 3, raio: 2, tipo: 'cometa', dica: 'Mire no planeta' },
  ],
] as const
export type Desafio = typeof desafios[number][number]
export const bonus = (d: Desafio) => ['arco', 'cometa', 'estrela'].includes(d.tipo)
export function centro(d: Desafio, s: number) {
  // Movement follows distance, including in slow motion and when paused.
  const left = clamp((d.s - s) / 45)
  if (d.tipo === 'bola') return d.x + 4.4 * left
  if (d.tipo === 'rover') return d.x - 3.8 * left
  if (d.tipo === 'satélite') return d.x - 2.8 * Math.sin(left * Math.PI)
  return d.x
}

// Each chapter has an independent physics clock. A single descending run
// remains usable for the original camera/physics tests and the atelier.
export class Trecho extends Run {
  readonly respostas: number[] = []
  readonly eventos: { desafio: Desafio; acertou: boolean }[] = []
  constructor(chapter: number, anterior = -1) {
    super(chapter)
    this.heranca = anterior
  }
  get pista() { return pistas[this.chapter] }
  // Vila and Gruta hand over to the next course at full speed.
  get passagem() { return this.chapter < pistas.length - 1 }
  get marco() { return this.pista.marcos[this.respostas.length] ?? Infinity }
  get indice() { return this.pista.inicio + this.respostas.length }
  get waiting() { return this.t >= this.marco }
  get aviso() {
    const d = desafios[this.chapter][this.eventos.length]
    return d && d.s - this.s < 38 && !this.flying && !this.waiting ? d.dica : ''
  }
  get ritmo() {
    if (this.waiting) return 0
    if (!Number.isFinite(this.marco) || this.marco === peakTime) return 1
    return 1 - .74 * smooth(this.t, this.marco - .65, this.marco)
  }
  choose(i: number) {
    if (!this.waiting || !Number.isInteger(i) || i < 0 || i > 2) return false
    if (this.marco === peakTime && !super.choose(parceiros[this.chapter][i])) return false
    if (!this.flying) this.assinatura = this.indice * 3 + i
    this.respostas.push(i)
    return true
  }
  tick(dt: number) {
    if (this.waiting) {
      this.age += dt
      return
    }
    const anterior = this.pista.marcos[this.respostas.length - 1]
    this.encontro = Math.max(
      Number.isFinite(this.marco) && this.marco !== peakTime ? smooth(this.t, this.marco - .9, this.marco) : 0,
      anterior === undefined || anterior === peakTime ? 0 : 1 - smooth(this.t, anterior, anterior + .9),
    )
    super.tick(dt * this.ritmo)
    if (this.waiting) {
      this.t = this.marco
      if (!this.flying) this.encontro = 1
      this.input = 0
    }
    const d = desafios[this.chapter][this.eventos.length]
    if (!d || this.s < d.s) return
    const dentro = Math.abs(this.offset - centro(d, d.s)) <= d.raio
    const acertou = bonus(d) ? dentro : !dentro
    this.eventos.push({ desafio: d, acertou })
    if (acertou) {
      if (bonus(d)) {
        this.boost = 1
        if (d.tipo === 'cometa') this.pop()
      }
      else this.forward = Math.min(handling.limit, this.forward + 1.25)
    } else if (!bonus(d)) {
      // A soft bump, never a missed decision, lost answer or forced restart.
      this.forward = Math.max(handling.cruise, this.forward * .8)
      this.impulse = .72
    }
  }
}

export class Travessia {
  readonly trechos = [new Trecho(0)]
  get atual() { return this.trechos[this.trechos.length - 1] }
  get fim() { return this.atual.done && this.trechos.length === pistas.length }
  get respostas() { return this.trechos.flatMap(t => t.respostas) }
  get coroas() { return this.trechos.reduce((n,t) => n + t.score, 0) }
  get melhor() { return Math.max(...this.trechos.map(t => t.best)) }
  proximo() {
    const r = this.atual
    if (!r.done || this.fim || r.respostas.length !== r.pista.marcos.length) return false
    const seguinte = new Trecho(r.chapter + 1, r.pick)
    seguinte.assinatura = r.assinatura
    // The ride carries on: speed, turbo and the crown chain cross the change.
    // Clock, score and crowns start fresh on each course.
    seguinte.forward = r.forward
    seguinte.turbo = r.turbo
    seguinte.turboTime = r.turboTime
    seguinte.streak = r.streak
    this.trechos.push(seguinte)
    return true
  }
}
