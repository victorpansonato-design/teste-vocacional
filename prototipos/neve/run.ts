export const { sin, cos, PI, abs, max, min } = Math
export const clamp = (v: number, l = 0, h = 1) => max(l, min(h, v))
export const smooth = (v: number, a = 0, b = 1) => {
  const f = clamp((v - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export const lerp = (a: number, b: number, f: number) => a + (b - a) * f
// Terrain coordinates: s in downhill metres, x relative to the piste centre.
// The approach opens into the valley. A steeper compression leads to the lip.
const valley = (s: number) =>
  12 * sin((s + 9) / 45) - 6 * sin((s + 3) / 29) + 3.4 * sin((s - 18) / 18) * (1 - smooth(s, 165, 218))
// A shared ramp has a straight approach and a fixed landing. Away from it each
// course has an independent centre line, sampled by scenery, physics and camera.
export function curve(s: number, chapter = 0) {
  const base = valley(s)
  if (!chapter) return base
  const free = 1 - smooth(s, 148, 218) + smooth(s, 305, 370)
  const line = chapter === 1
    ? 9 * sin(s / 22 - 1) - 5 * sin(s / 46)
    : 14 * cos((s + 31) / 39) - 4.6 * cos(s / 15)
  return lerp(base, line, free)
}
export const grade = (s: number) =>
  -0.253 * s + 1.87 * cos((s + 27) / 24) + 0.51 * sin((s - 12) / 12) + 1.65 * cos((s - 195) / 44)
export const slope = (s: number) => (grade(s + 0.1) - grade(s - 0.1)) * 5
export const lift = 238,
  land = 282,
  finish = 454,
  peakTime = 16,
  landingTime = 19.5,
  endTime = 30
// Cue clock marks for HUD, audio and QA: takeoff, held question, landing, finish.
export const cues = { takeoff: 14, question: peakTime, landing: landingTime, end: endTime } as const
export const rampLength = 14,
  rampHeight = 3.2
export const ramp = (s: number) => rampHeight * clamp((s - lift + rampLength) / rampLength) ** 2
export const halfRoad = (s: number) =>
  8.25 + 1.25 * cos((s - 3) / 28) + 0.75 * sin(s / 12) - 0.85 * smooth(s, 68, 95) * (1 - smooth(s, 112, 148))
export const bank = (s: number) =>
  clamp(-(curve(s + 6) + curve(s - 6) - 2 * curve(s)) * 0.22, -0.115, 0.115) *
  (1 - smooth(s, 195, 219) + smooth(s, land, land + 32))
export function road(s: number, x: number) {
  const a = abs(x),
    rim = a - halfRoad(s)
  const margin = smooth(rim, -1.6, 4)
  const flank = smooth(rim, 2, 27)
  const ridge = sin(s * 0.039 + x * 0.022) * 0.5 + 0.5
  const shelf = (10 * ridge - 6.4 + 2 * cos(s * 0.08 + x * 0.15)) * flank
  const berm = margin * (1.42 + 0.54 * sin(s * 0.24 + x * 0.35) + 0.22 * cos(s * 0.59 + x * 0.74))
  const surface = bank(s) * clamp(x, -10, 10) + 0.18 * sin(s * 0.17 + x * 0.45) * smooth(a, 1.2, 6.8)
  return grade(s) + surface + berm + shelf
}
export function surface(s: number, x: number) {
  return road(s, x) + (s <= lift && abs(x) <= 4.1 ? ramp(s) : 0)
}
export function gradients(s: number, x: number, chapter = 0) {
  const dx = (road(s, x + 0.05) - road(s, x - 0.05)) * 10
  const ds = (road(s + 0.05, x) - road(s - 0.05, x)) * 10
  const lip =
    s > lift - rampLength && s <= lift && abs(x) <= 4.1
      ? (2 * rampHeight * (s - lift + rampLength)) / rampLength ** 2
      : 0
  return { dx, ds: ds + lip - dx * (curve(s + 0.05, chapter) - curve(s - 0.05, chapter)) * 10 }
}
export const ice = (s: number) => smooth(s, 88, 101) * (1 - smooth(s, 111, 123))
export function iceAt(s: number, chapter: number) {
  if (!chapter) return ice(s)
  return chapter === 1 ? smooth(s, 115, 130) * (1 - smooth(s, 146, 165)) : 0
}
export const loose = (s: number, x: number) => smooth(abs(x) / halfRoad(s), 0.52, 0.91)

export const handling = {
  start: 18.05,
  cruise: 19.7,
  gravity: 9.81,
  drag: 0.0071,
  drive: 2.75,
  edgeBrake: 1.55,
  limit: 27.3,
  grip: 6.5,
  // Extra edge and grip rate while the stick opposes the current carve.
  reverse: 0.75,
}
// Every fifth coin in a row lights an automatic, gentle turbo. Seconds count only
// on the snow: the jump and the held question pause them.
export const turboRule = { chain: 5, seconds: 2, gain: 0.12, rise: 5, fall: 2.6 } as const
const span = land - lift
const launchY = surface(lift, 0),
  landingY = road(land, 0)
const launchSlope = slope(lift) + (2 * rampHeight) / rampLength
// Ballistic arc in world space, constrained to the authored lip tangent and landing.
const arcDrop = launchY + span * launchSlope - landingY
export const flightY = (p: number) => launchY + span * launchSlope * p - arcDrop * p * p
export function distance(t: number) {
  if (t < 14) return (lift * t) / 14
  if (t < 16) return lift + span * 0.5 * (1 - ((16 - t) / 2) ** 1.7)
  if (t <= 17.5) return lift + span * 0.5
  if (t < landingTime) return lift + span * 0.5 * (1 + ((t - 17.5) / 2) ** 1.7)
  const k = max(0, t - 28)
  return land + ((t - landingTime - (k * k) / 4) * (finish - land)) / 9.5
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
  // The collection line eases back into the corridor where steering is assisted.
  const free = (1 - smooth(s, 186, 217) + smooth(s, land, land + 20)) * (1 - smooth(s, 413, 444))
  // First pair is in reach on the assisted line, just clear of Lia's head.
  const x = i < 2 ? 1.19 : 3.6 * sin(s * 0.047 + 0.1) * free
  return { s, x, got: false }
})
// Feed the same fixed steps to gameplay, QA and high-refresh displays.
export class PhysicsClock {
  carry = 0
  advance(seconds: number, step: (dt: number) => void) {
    const dt = 1 / 120
    this.carry += clamp(seconds, 0, 0.1)
    while (this.carry + 1e-10 >= dt) {
      step(dt)
      this.carry -= dt
    }
  }
}
export class Run {
  readonly chapter: number
  constructor(chapter = 0) {
    this.chapter = chapter
    if (chapter) {
      for (const coin of this.coins) {
        const s = coin.s
        const free = smooth(s, 0, 30) * (1 - smooth(s, 186, 217) + smooth(s, land, land + 20)) * (1 - smooth(s, 413, 444))
        coin.x = free * (chapter === 1 ? 3.55 * cos(s / 21 + 0.42) : 3.25 * sin(s / 17 - 0.65))
      }
    }
  }
  center(s: number) { return curve(s, this.chapter) }
  t = 0
  forward = handling.start
  edge = 0
  slip = 0
  braking = 0
  get compression() {
    return smooth(this.s, lift - 10, lift - 1) * (1 - smooth(this.s, lift, lift + 4)) + this.impulse
  }
  age = 0
  offset = 0
  velocity = 0
  input = 0
  steer = 0
  braidLean = 0
  score = 0
  pick = -1
  heranca = -1
  assinatura = -1
  encontro = 0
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
  /** Smoothed turbo intensity, 0..1. Scales progression speed by up to +12%. */
  turbo = 0
  /** Seconds of turbo left on the snow. */
  turboTime = 0
  /** Fraction of the current chain towards the next turbo, 0..1. */
  get charge() {
    return (this.streak % turboRule.chain) / turboRule.chain
  }
  get boosting() {
    return this.turboTime > 0
  }
  get s() {
    return distance(this.t)
  }
  get waiting() {
    return this.t === peakTime && this.pick < 0
  }
  get done() {
    return this.t >= endTime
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
    return (
      (this.flying
        ? flightY(p) - road(this.s, this.offset)
        : surface(this.s, this.offset) - road(this.s, this.offset)) +
      this.jump * 1.18
    )
  }
  get jump() {
    return sin(PI * this.hop)
  }
  get x() {
    return this.center(this.s) + this.offset
  }
  get y() {
    return this.flying ? flightY(this.air) : surface(this.s, this.offset) + this.jump * 1.18
  }
  get assist() {
    return smooth(this.s, 187, 217) * (1 - smooth(this.s, land, land + 15)) + smooth(this.s, 413, 447)
  }
  get focus() {
    return smooth(this.t, 14.35, 15.96) * (1 - smooth(this.t, 17.38, 19.33))
  }
  get speed() {
    return this.waiting || this.done
      ? 0
      : (1 - smooth(this.t, 28, 30)) *
          (this.forward / 18) *
          (1 + this.boost * 0.28) *
          (1 + turboRule.gain * this.turbo) *
          (1 - this.focus)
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
    // t is a cue clock linked to distance on snow and real time during the trick.
    const icy = iceAt(old, this.chapter),
      soft = loose(old, this.offset)
    const assist = this.assist
    const steer = clamp(this.input, -1, 1) * (1 - assist)
    const bend = -bank(old)
    const opposing = max(0, (-steer * this.velocity) / 7)
    this.braking = lerp(this.braking, clamp(opposing + soft * 0.35), 1 - Math.exp(-dt * 9))
    const targetEdge = clamp(steer + bend * 2.7, -1, 1)
    // Reversal bites quickly but stays continuous: rates rise, positions never jump.
    const reversing = (targetEdge - this.edge) * this.edge < 0 ? clamp(abs(targetEdge - this.edge)) : 0
    this.edge = lerp(this.edge, targetEdge, 1 - Math.exp(-dt * 10 * (1 + handling.reverse * reversing)))
    if (!this.flying) {
      const { ds, dx } = gradients(old, this.offset, this.chapter)
      const gradeAlong = ds + dx * ((curve(old + 0.1) - curve(old - 0.1)) * 5 + this.velocity / this.forward)
      const gravity = (-handling.gravity * gradeAlong) / Math.hypot(1, gradeAlong)
      const friction =
        0.65 + soft * 0.95 - 0.39 * icy + handling.edgeBrake * this.braking + 0.48 * this.edge ** 2
      const acc =
        gravity + handling.drive + (old >= land ? 0.34 : 0) - friction - handling.drag * this.forward ** 2
      this.forward = clamp(
        this.forward + acc * dt,
        lerp(handling.start, handling.cruise, smooth(old, 0, 52)),
        handling.limit,
      )
    }
    // Fast takeoff, ease into the decision. The held frame still has no time limit.
    const flightRate = prev < peakTime
      ? lerp(2.48, 1.18, smooth(prev, 14.8, peakTime))
      : lerp(1.27, 2.1, smooth(prev, 17.3, 18.6))
    // The turbo only quickens the ride on snow; the jump keeps its authored timing.
    const onSnow = prev < 14 || prev >= landingTime
    const turbo = onSnow ? 1 + turboRule.gain * this.turbo : 1
    const rate = prev < 14 ? (this.forward / 17) * turbo :
      prev < landingTime ? flightRate : ((this.forward * 9.5) / (finish - land)) * turbo
    const gate = prev < 14 ? 14 : prev < landingTime ? (this.pick < 0 ? peakTime : landingTime) : 30
    const next = prev + dt * rate * (1 + this.boost * 0.28)
    this.t = next >= gate - 1e-9 ? gate : next
    const s = this.s
    this.hop = max(0, this.hop - dt / 1.04)
    this.boost = max(0, this.boost - dt * 0.65)
    this.impulse = max(0, this.impulse - dt * 2.5)
    this.sparks = max(0, this.sparks - dt * 0.65)
    if (onSnow) {
      this.turboTime = max(0, this.turboTime - dt)
      const goal = this.turboTime > 0 ? 1 : 0
      const k = goal > this.turbo ? turboRule.rise : turboRule.fall
      this.turbo = lerp(this.turbo, goal, 1 - Math.exp(-dt * k))
      if (this.turbo < 1e-4 && !goal) this.turbo = 0
    }
    if (prev < landingTime && this.t >= landingTime) {
      this.forward *= 0.93
      this.impulse = 1
      this.energy = 4
    }
    if (this.waiting) {
      this.input = 0
      this.velocity = 0
    }
    const auto = 1 - smooth(abs(steer), 0.01, 0.25)
    const limit = Math.min(5.45, halfRoad(s) - 1.85)
    const nearEdge = smooth(abs(this.offset), limit - 1.45, limit)
    // Gentle first seconds: the same stick asks for a softer line on the opening straight.
    const ease = lerp(0.74, 1, smooth(old, 6, 48))
    const carve = (this.edge - bend * 2.7) * this.forward * 0.48 * ease
    const target = lerp(carve - auto * this.offset * 0.82, -this.offset * 4, assist)
    const outward = target * this.offset > 0
    const counter = target * this.velocity < 0 ? smooth(abs(target - this.velocity), 0, 6) : 0
    const grip =
      handling.grip * (1 - 0.53 * icy + 0.34 * soft + assist) * (1 + handling.reverse * counter * (1 - assist))
    this.velocity = lerp(this.velocity, target * (outward ? 1 - nearEdge : 1), 1 - Math.exp(-dt * grip))
    this.offset += this.velocity * dt
    if (abs(this.offset) > limit) {
      this.offset = Math.sign(this.offset) * limit
      if (this.velocity * this.offset > 0) this.velocity *= -0.18
    }
    this.slip = abs(this.velocity - target) / 9
    this.steer = lerp(
      this.steer,
      clamp(this.velocity * 0.084 + this.edge * 0.39, -1, 1),
      1 - Math.exp(-dt * 10),
    )
    this.braidLean = lerp(this.braidLean, this.steer, 1 - Math.exp(-dt * 5.8))
    for (const c of this.coins) {
      if (c.got || old > c.s + 1 || s < c.s - 0.9) continue
      if (abs(c.x - this.offset) < 1.34) {
        c.got = true
        this.score++
        this.energy = min(4, this.energy + 0.22)
        this.streak++
        this.best = max(this.streak, this.best)
        if (this.streak % turboRule.chain === 0) this.turboTime = turboRule.seconds
      } else if (s > c.s + 1) this.streak = 0
    }
  }
}
