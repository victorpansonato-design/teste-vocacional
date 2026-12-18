import { Run, clamp, handling, instante, landingTime, peakTime, placas, smooth } from './run.ts'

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
    { s: 154, x: -0.6, raio: 1.63, tipo: 'cavalete', dica: 'Desvie do cavalete' },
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
    { s: 145, x: -0.6, raio: 1.45, tipo: 'rover', dica: 'Desvie do robô' },
    { s: 190, x: 0.3, raio: 1.3, tipo: 'meteoro', dica: 'Meteorito na pista' },
    { s: 349, x: 0, raio: 1.35, tipo: 'satélite', dica: 'Desvie do satélite' },
    { s: 410, x: -3.1, raio: 2.1, tipo: 'estrela', dica: 'Pegue a estrela' },
    { s: 519, x: 0.6, raio: 1.45, tipo: 'rover', dica: 'Desvie da nave' },
    { s: 572, x: 3, raio: 2, tipo: 'cometa', dica: 'Mire no planeta' },
  ],
] as const
export type Desafio = typeof desafios[number][number]
export const bonus = (d: Desafio) => ['arco', 'cometa', 'estrela'].includes(d.tipo)

// Trade the crown chain for speed. A narrow pair of chevrons on the other
// side of a hazard marks the entrance and exit of each express lane.
export const linhasRapidas = [
  [{ s: 154, x: -3.95 }, { s: 567, x: -3.8 }],
  [{ s: 54, x: 4 }, { s: 519, x: -3.75 }],
  [{ s: 145, x: -3.95 }, { s: 519, x: 3.9 }],
]
export const faixa = { largura: 2.5, comprimento: 12 }
export const tempoManobra = { abre: 16.6, ideal: 17.2, fimIdeal: 17.9, fecha: 18.5 } as const
type Pouso = 'normal' | 'bom' | 'perfeito'
const metas = ['Pegue 5 coroas seguidas', 'Ilumine 2 placas de gelo', 'Atravesse 2 anéis']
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
  private resultado: Pouso = 'normal'
  private entrada = false
  private fimIma = -Infinity
  private coletadas = 0
  readonly acesas = new Set<number>()
  atalhos = 0
  aneis = 0
  readonly lembrancas: readonly number[]
  constructor(chapter: number, anterior = -1, lembrancas: readonly number[] = []) {
    super(chapter)
    this.heranca = anterior
    this.lembrancas = lembrancas
  }
  get pista() { return pistas[this.chapter] }
  get janelaManobra() {
    return this.pick >= 0 && !this.waiting && this.inicioManobra === -Infinity &&
      this.t >= tempoManobra.abre && this.t <= tempoManobra.fecha
  }
  get noAlvo() {
    return this.janelaManobra && this.t >= tempoManobra.ideal && this.t <= tempoManobra.fimIdeal
  }
  manobrar() {
    if (!this.janelaManobra) return false
    this.inicioManobra = this.t
    return true
  }
  get pouso() { return this.resultado }
  get instanteManobra() { return Number.isFinite(this.inicioManobra) ? this.inicioManobra : null }
  // Ao retomar, derive a duração do ímã dos portões já atravessados.
  restaurarSalto(manobra: number | null, pouso: Pouso) {
    this.inicioManobra = manobra ?? -Infinity
    this.resultado = pouso
    if (this.chapter === 2) {
      for (const e of this.eventos)
        if (e.acertou && bonus(e.desafio)) this.fimIma = e.desafio.s + 54
    }
  }
  get objetivo() { return metas[this.chapter] }
  get metaCumprida() {
    if (this.chapter === 0) return this.best >= 5
    return this.chapter === 1 ? this.acesas.size >= 2 : this.aneis >= 2
  }
  get placa() { return placas.findIndex(([a, b]) => this.s >= a && this.s <= b) }
  get aderenciaGelo() {
    return this.chapter === 1 ? (this.acesas.has(this.placa) ? .95 : .34) : super.aderenciaGelo
  }
  get magnetismo() { return smooth(this.fimIma - this.s, 0, 10) }
  get alcance() { return super.alcance + this.magnetismo * 1.65 }
  // Vila and Gruta hand over to the next course at full speed.
  get passagem() { return this.chapter < pistas.length - 1 }
  get marco() { return this.pista.marcos[this.respostas.length] ?? Infinity }
  get indice() { return this.pista.inicio + this.respostas.length }
  get waiting() { return this.t >= this.marco }
  get aviso() {
    const d = desafios[this.chapter][this.eventos.length]
    if (this.flying || this.waiting) return ''
    if (d && d.s - this.s < 38) {
      if (linhasRapidas[this.chapter].some(l => l.s === d.s)) return 'Desvie ou siga as setas de impulso'
      return d.dica
    }
    if (this.chapter === 1 && placas.some(([a]) => this.s > a - 32 && this.s < a + 8))
      return 'Pegue 2 coroas seguidas no gelo'
    if (this.magnetismo > 0) return 'Ímã de coroas!'
    return ''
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
    const antes = this.s, tempo = this.t, pontos = this.score
    super.tick(dt * this.ritmo)
    if (this.waiting) {
      this.t = this.marco
      if (!this.flying) this.encontro = 1
      this.input = 0
    }
    if (tempo < landingTime && this.t >= landingTime && Number.isFinite(this.inicioManobra)) {
      // A late board still on edge gets the normal safe landing. Only a
      // centred input with a fully released grab earns the strongest push.
      const alvo = this.inicioManobra >= tempoManobra.ideal && this.inicioManobra <= tempoManobra.fimIdeal
      const estavel = Math.abs(this.velocity) < 1 && Math.abs(this.offset) < .45
      if (estavel && this.torcao < .4) {
        this.resultado = alvo && this.torcao === 0 ? 'perfeito' : 'bom'
        this.boost = this.resultado === 'perfeito' ? .8 : .45
      }
    }
    if (this.chapter === 1) {
      const placa = this.placa
      if (placa < 0 || !this.streak) this.coletadas = 0
      else if (this.score > pontos) {
        this.coletadas++
        if (this.coletadas >= 2) this.acesas.add(placa)
      }
    }
    const s = this.s
    for (const linha of linhasRapidas[this.chapter]) {
      const inicio = linha.s - faixa.comprimento
      if (antes < inicio && s >= inicio) this.entrada = true
      if (this.entrada && Math.abs(this.offset - linha.x) > faixa.largura / 2 && s >= inicio && antes < linha.s)
        this.entrada = false
      if (this.entrada && antes < linha.s && s >= linha.s) {
        this.entrada = false
        this.atalhos++
        this.boost = 1
      }
    }
    const d = desafios[this.chapter][this.eventos.length]
    if (!d || this.s < d.s) return
    const dentro = Math.abs(this.offset - centro(d, d.s)) <= d.raio
    const acertou = bonus(d) ? dentro : !dentro
    this.eventos.push({ desafio: d, acertou })
    if (acertou) {
      if (bonus(d)) {
        this.aneis++
        if (this.chapter === 2) this.fimIma = d.s + 54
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
    const seguinte = new Trecho(r.chapter + 1, r.pick, this.respostas)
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
