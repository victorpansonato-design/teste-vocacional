export const { sin, cos, PI, abs, max, min } = Math
export const clamp = (v: number, l = 0, h = 1) => max(l, min(h, v))
export const smooth = (v: number, a = 0, b = 1) => {
  const f = clamp((v - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export const lerp = (a: number, b: number, f: number) => a + (b - a) * f
export const curve = (s: number) => 12 * sin((s + 9) / 45) - 6 * sin((s + 3) / 29)
export const grade = (s: number) => -0.238 * s + 1.12 * cos(s / 26) + 0.27 * sin(s / 14)
export const slope = (s: number) => (grade(s + 0.1) - grade(s - 0.1)) * 5
export const lift = 238,
  land = 282,
  finish = 454,
  peakTime = 16,
  landingTime = 19.5
export const ramp = (s: number) => 2.9 * clamp((s - lift + 14) / 14) ** 2
export const halfRoad = (s: number) => 7.4 + 1.1 * cos(s / 24)
export function road(s: number, x: number) {
  const edge = max(0, abs(x) - halfRoad(s) + 0.9)
  return grade(s) + min(3, edge * edge * 0.16) * (1 + 0.25 * cos(s / 3)) + 0.002 * x * x
}
export function distance(t: number) {
  if (t < 14) return t * 17
  if (t <= 16) {
    const p = (t - 14) / 2
    return lift + 22 * (1 - (1 - p) ** 1.7)
  }
  if (t <= 17.5) return lift + 22
  if (t < 19.5) return lift + 22 + 22 * ((t - 17.5) / 2) ** 1.7
  const k = max(0, t - 28)
  return land + ((t - 19.5) * (finish - land)) / 9.5 - (k * k * (finish - land)) / 38
}
export const choices = [
  {
    title: 'Montar as lanternas',
    name: 'Chama solar',
    color: '#ff6431',
    light: '#ffe37b',
    message: 'As suas lanternas acenderam a ponte.',
  },
  {
    title: 'Desenhar as projeções',
    name: 'Aurora rosa',
    color: '#ed167d',
    light: '#ff9adc',
    message: 'Seu desenho iluminou o céu da vila.',
  },
  {
    title: 'Ensinar a turma',
    name: 'Pulso polar',
    color: '#00acc2',
    light: '#69fff7',
    message: 'A turma acendeu a pista junto com você.',
  },
]
export const gems = Array.from({ length: 30 }, (_, i) => {
  const s = i < 16 ? 9 + 13 * i : land + 6 + (i - 16) * 11.7
  return { s, x: 3.6 * sin(s * 0.047 + 0.1), got: false }
})
export class Run {
  t = 0
  age = 0
  offset = 0
  velocity = 0
  input = 0
  steer = 0
  score = 0
  pick = -1
  hop = 0
  boost = 0
  impulse = 0
  sparks = 0
  energy = 3
  streak = 0
  best = 0
  trick = false
  touches = 0
  coins = gems.map((c) => ({ ...c }))
  get s() {
    return distance(this.t)
  }
  get waiting() {
    return this.t === peakTime && this.pick < 0
  }
  get done() {
    return this.t >= 30
  }
  get flying() {
    return this.t >= 14 && this.t < landingTime
  }
  get change() {
    return smooth(this.t, 16.15, 16.9)
  }
  get air() {
    return clamp((this.s - lift) / (land - lift))
  }
  get height() {
    const p = this.air
    return (this.s < lift ? ramp(this.s) : 2.9 * (1 - p) + 22 * p * (1 - p)) + this.jump * 1.18
  }
  get jump() {
    return sin(PI * this.hop)
  }
  get x() {
    return curve(this.s) + this.offset
  }
  get y() {
    return road(this.s, this.offset) + this.height
  }
  get focus() {
    return smooth(this.t, 14.35, 15.96) * (1 - smooth(this.t, 17.38, 19.33))
  }
  get speed() {
    return this.waiting || this.done
      ? 0
      : (1 - smooth(this.t, 28, 30)) * (1 + this.boost * 0.28) * (1 - this.focus)
  }
  choose(i: number) {
    if (!this.waiting || !choices[i]) return false
    this.pick = i
    this.t = peakTime + 0.00001
    this.sparks = 1
    return true
  }
  power() {
    if (this.energy < 1 || this.boost > 0 || this.flying || this.t > 27 || (this.t > 11.8 && this.t < 14))
      return false
    this.energy--
    this.boost = 1
    return true
  }
  pop() {
    if (this.hop > 0 || this.flying || this.t > 28.4 || (this.t > 12.3 && this.t < 14)) return false
    this.hop = 1
    this.trick = true
    return true
  }
  // Run at fixed intervals. The question holds the trajectory but not the ambient clock.
  tick(dt: number) {
    this.age += dt
    if (this.waiting || this.done) return
    const old = this.s,
      prev = this.t
    this.t = min(this.pick < 0 ? peakTime : 30, this.t + dt * (1 + this.boost * 0.28))
    const s = this.s
    this.hop = max(0, this.hop - dt / 1.04)
    this.boost = max(0, this.boost - dt * 0.65)
    this.impulse = max(0, this.impulse - dt * 2.5)
    this.sparks = max(0, this.sparks - dt * 0.65)
    if (prev < landingTime && this.t >= landingTime) {
      this.impulse = 1
      this.energy = 4
    }
    if (this.waiting) {
      this.input = 0
      this.velocity = 0
    }
    const auto = 1 - smooth(abs(this.input), 0.01, 0.25)
    const returnRate = smooth(s, 190, 226) * (1 - smooth(s, land, land + 16)) + smooth(s, 413, 447)
    const target = lerp(this.input * 9 - auto * this.offset * 0.72, -this.offset * 3, returnRate)
    this.velocity = lerp(this.velocity, target, 1 - Math.exp(-dt * 6))
    // Preserve a clear camera corridor even under full lock on a bend.
    const limit = Math.min(4.61, halfRoad(s) - 1.85)
    this.offset = clamp(this.offset + this.velocity * dt, -limit, limit)
    this.steer = lerp(this.steer, clamp(this.velocity * 0.107, -1, 1), 1 - Math.exp(-dt * 9))
    for (const c of this.coins) {
      if (c.got || old > c.s + 1 || s < c.s - 0.9) continue
      if (abs(c.x - this.offset) < 1.34) {
        c.got = true
        this.score++
        this.energy = min(4, this.energy + 0.22)
        this.streak++
        this.best = max(this.streak, this.best)
      } else if (s > c.s + 1) this.streak = 0
    }
  }
}
