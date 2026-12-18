import { smooth, lerp, abs, clamp, Run, bank, grade, halfRoad, road, handling, PI } from './run.ts'
import { giroNoAr, manobra, saltoDe } from './poses.ts'

export type Folha = 'voo' | 'troca' | 'retorno' | 'partida'

// Only the experimental model in ?atelier uses continuous 3D rotation.
export function giro(r: Run, reduced:boolean) {
  const spin = reduced ? PI * r.focus : PI * (smooth(r.t,14,15.95) + smooth(r.t,17.38,19.47))
  return spin + 0.94 * r.focus + (r.passagem ? 0 : 4.16 * smooth(r.t, 28.65, 30))
}

// While a ground decision approaches, Lia straightens up and rises above the line.
// Lia stays above this fraction of the screen on every decision, in the air and
// on the snow: the photos and the caption take the rest.
export const tetoPergunta = 0.405
// Height of the airborne cel at the held question.
export const alturaPergunta = (aspect: number) => Math.min(0.355, aspect * 0.8)
// Ground speed of the new descent, from the cruising pace to the turbo ceiling.
export const ritmo = (r: Run) => smooth(r.forward, handling.cruise - 4, handling.limit)

// Shot coordinates are fractions of the mobile viewport. Align poses at the tail
// when riding, and at the centre of mass during a spin.
export function shot(r: Run, aspect: number, reduced: boolean) {
  const t = r.t
  const salto = saltoDe(r)
  // Only the first course opens on the close-up. A new course starts mid-ride,
  // and a run that hands over to the next one keeps riding through the finish.
  const begin = r.chapter > 0 ? 0 : 1 - smooth(t, 0.85, 3.9)
  const final = r.passagem ? 0 : smooth(t, 29.17, 30)
  const edge = smooth(t, 12.34, 13.78) * (1 - smooth(t, 13.78, 14.42))
  // Spread the lift over the accelerated air clock without floating before the lip.
  const fly = smooth(t, 13.96, 14.86) * (1 - smooth(t, 18.42, 19.5))
  const trick = smooth(t, 14.72, 15.92) * (1 - smooth(t, 17.44, 18.62))
  const change = smooth(t, 16, 16.68) * (1 - smooth(t, 17.3, 18.36))
  const after = smooth(t, 19.35, 19.67) * (1 - smooth(t, 19.67, 20.7))
  // Let the first edge movement lead the weight transfer on a reversal.
  const lean = r.steer * 0.76 + r.edge * 0.13 - bank(r.s) * 1.55
  const pressure = smooth(abs(lean), 0.02, 0.87)
  let sheet: Folha = 'partida',
    frame = 0
  const tail = 0.708 - 0.315 * r.encontro + 0.083 * begin + 0.042 * edge + 0.038 * after
  const size =
    0.208 + 0.083 * r.encontro +
    0.093 * begin +
    0.041 * edge +
    0.042 * after -
    0.012 * ritmo(r) -
    0.009 * pressure - 0.009 * r.compression
  const spin = giroNoAr(r)
  // Keep one board and one set of bindings per outfit while carving.
  // Direction changes continuously through the rig, never via a pose threshold.
  if (t < 16.48 && r.heranca >= 0) {
    sheet = t >= 14 && t < 15.08 ? 'retorno' : 'troca'
    frame = t < 14 ? 3 + r.heranca : r.heranca
  } else if (t >= 14 && t < 16.48) {
    sheet = 'voo'
    frame = t < 14.93 ? 0 : t < 15.27 ? 1 : 2
  } else if (t >= 16.48 && t < 17.94) {
    sheet = 'troca'
    frame = r.pick
  } else if (t >= 17.94 && t < 19.48) {
    sheet = 'retorno'
    frame = r.pick
  } else if (t >= 19.48) {
    sheet = 'troca'
    frame = 3 + r.pick
  }
  if (t >= 29.58 && !r.passagem) {
    sheet = 'troca'
    frame = r.pick
  }
  // The trick of each world: a flip or a tweak, never under reduced motion.
  const move = reduced ? { angulo: 0, envelope: 0 } : manobra(r)
  // An optional grab pulls the knees across the chest. Roll back to the
  // running edge as the board meets the snow, even after a very late tap.
  const grab = reduced ? 0 : r.torcao
  const extra = salto.lado * .43 * grab * (1 - smooth(t, 19.12, 19.5))
  const space = Math.max(move.envelope, grab)
  // Pull the cel back while it rotates, so the widest diagonal still fits.
  const roomy = Math.min(0.292, aspect * 0.62)
  const question = alturaPergunta(aspect)
  const airHeight = lerp(lerp(0.3, question, trick) + change * 0.05, roomy, space)
  const h = Math.min(lerp(lerp(size, airHeight, fly), 0.395, final), aspect * (0.8 + 0.04 * change))
  // Screen-space arc: rise from the lip to the held question, then fall.
  // The bob only lifts the cel, so the decision line is never crossed.
  const peak = tetoPergunta - 0.005 - question / 2
  const bob = reduced ? 0 : 0.005 * (Math.sin(r.age * 2.4) - 1)
  const floating = peak + salto.arco * (1 - trick) + 0.17 * change + bob + 0.05 * move.envelope * (1 - trick)
  const y = lerp(lerp(tail - h * 0.5, floating, fly), 0.264, final)
  const roll = reduced
    ? 0
    : lerp(lerp((-lean * 0.225 + bank(r.s) * 0.75) * (1 - 0.7 * r.encontro), spin, fly), -0.04, final) + r.jump * 0.15 + move.angulo + extra
  return {
    tail,
    sheet,
    frame,
    pressure,
    h,
    y,
    roll,
    begin,
    edge,
    fly,
    trick,
    change,
    after,
    final,
    lean,
    spinning: move.envelope,
    grab,
    trickRoll: move.angulo + extra,
    pan: reduced ? 0 : clamp(lean, -1, 1) * 0.067 * (1 - fly),
  }
}

// Projection follows the board. The pose atlas never sets the chase camera height.
// Tuned for the ~35 m/s descent: look-ahead in seconds, not metres.
export const cameraRig = {
  distance: 8.9,
  height: 4.21,
  fov: 56,
  anticipation: 0.78,
  damping: 8.4,
  roll: 0.036,
  kick: 0.035,
}
export class Follow {
  yaw = 0
  pitch = 0
  last = -1
  sample(r: Run, v: ReturnType<typeof shot>, reduced: boolean, dt: number, rig = cameraRig) {
    const { s, t } = r
    const { begin, edge, fly, trick, change, after, final } = v
    const salto = saltoDe(r)
    const speed = ritmo(r)
    const surge = reduced ? 0 : r.turbo * (1 - Math.max(edge, fly, final))
    const ahead = 6 + rig.anticipation * clamp(r.forward, 15, 45)
    const bend = Math.atan2(r.center(s + ahead) - r.center(s), ahead)
    const tangent = Math.atan2(r.center(s + 4) - r.center(s - 4), 8)
    const heading = lerp(tangent, bend, 0.54)
    const downhill = Math.atan2(grade(s - 4) - grade(s + ahead), ahead + 4)
    const target = Math.atan2(rig.height, rig.distance) + 0.58 * (downhill - 0.245)
    // Snap only on a new course or a teleport: a slow frame at 40 m/s is not one.
    const k = this.last < 0 || s < this.last || s - this.last > 30 ? 1 : 1 - Math.exp(-dt * rig.damping)
    this.last = s
    this.yaw = lerp(this.yaw, heading, k)
    this.pitch = lerp(this.pitch, target, k)
    // Each world circles Lia from its own side while she hangs in the air.
    const orbit = reduced ? 0 : salto.orbita * trick - salto.lado * (0.14 * change + 0.045 * fly) + salto.varredura * v.spinning
    const yaw = this.yaw + v.pan * 0.38 + orbit
    const launch = smooth(t, 13.86, 14.48) * (1 - smooth(t, 14.48, 15.72))
    const d =
      rig.distance +
      1.1 * speed - 0.42 * surge -
      2.42 * begin -
      1.34 * edge -
      (2.25 - salto.distancia) * fly -
      1.12 * change -
      1.09 * after +
      launch * 3.46 * salto.decolagem
    const behind = s - Math.cos(yaw) * d
    const corridor = halfRoad(behind) - 2.1
    const tunnel = r.chapter ? 0 : smooth(behind, 82, 99) * (1 - smooth(behind, 110, 125))
    const limit = lerp(corridor, 2.25, tunnel)
    const x = clamp(r.x - Math.sin(yaw) * d, r.center(behind) - limit, r.center(behind) + limit)
    const aim =
      lerp(this.pitch, salto.mergulho, fly) + 0.295 * r.encontro -
      0.009 * begin -
      0.137 * edge - 0.032 * surge -
      0.036 * launch +
      0.016 * after -
      0.066 * trick +
      0.062 * final
    // Touchdown: one damped bounce of the camera, sized by each world's gravity.
    const landing = smooth(r.impulse, 0, 1)
    const kick = reduced ? 0 : -rig.kick * r.impulse * salto.pouso - 0.05 * salto.pouso * landing * landing * Math.sin(r.impulse * 9.4)
    const roll = reduced ? 0 : rig.roll * r.steer - 0.16 * bank(s) + salto.holandes * fly - 0.063 * change
    const punch = reduced ? 0 : 8 * launch * salto.decolagem + 6 * surge - 2 * edge + 3 * r.impulse * salto.pouso
    const fov = rig.fov + 6 * speed + punch - 2.5 * begin - 4 * edge + (2 + salto.lente) * fly - 7 * trick - 5 * change + 2 * after
    const tail = lerp(v.tail, v.y + v.h * 0.5, Math.max(fly, final))
    const angle = aim + Math.atan((tail * 2 - 1) * Math.tan((fov * PI) / 360))
    const rise = Math.hypot(r.x - x, s - behind) * Math.tan(angle)
    // A low hero angle never digs the lens into the landing slope.
    const floor = road(behind, x - r.center(behind)) + 1.35
    const y = Math.max(r.y + rise + kick, floor)
    return {
      x,
      y,
      behind,
      aim: aim + Math.atan2(y - r.y - rise - kick, Math.hypot(r.x - x, s - behind)),
      roll,
      fov,
      yaw: Math.atan2(r.x - x, s - behind),
      pan: -2 * v.pan + 0.08 * fly * (1 - trick),
    }
  }
}
