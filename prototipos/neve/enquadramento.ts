import { smooth, lerp, sin, abs, clamp, Run, bank, curve, grade, halfRoad, PI } from './run.ts'

export type Folha = 'curva' | 'pista' | 'voo' | 'troca' | 'retorno' | 'partida' | 'ciclo'

// Shot coordinates are fractions of the mobile viewport. Align poses at the tail
// when riding, and at the centre of mass during a spin.
export function shot(r: Run, aspect: number, reduced: boolean) {
  const t = r.t
  const begin = 1 - smooth(t, 0.85, 3.9)
  const edge = smooth(t, 12.34, 13.78) * (1 - smooth(t, 13.78, 14.42))
  const fly = smooth(t, 13.92, 14.45) * (1 - smooth(t, 18.42, 19.5))
  const trick = smooth(t, 14.72, 15.92) * (1 - smooth(t, 17.44, 18.62))
  const change = smooth(t, 16, 16.68) * (1 - smooth(t, 17.3, 18.36))
  const after = smooth(t, 19.35, 19.67) * (1 - smooth(t, 19.67, 20.7))
  const final = smooth(t, 29.17, 30)
  const lean = r.steer * 0.86 - bank(r.s) * 1.55
  const arc = abs(lean)
  let sheet: Folha = 'partida',
    frame = 0
  const tail = 0.708 + 0.083 * begin + 0.042 * edge + 0.038 * after
  let size =
    0.208 +
    0.093 * begin +
    0.041 * edge +
    0.042 * after -
    0.012 * smooth(r.forward, 16, 21) -
    0.015 * r.compression
  let spin = 0
  let anchor = 0.5
  if (t < 14) {
    if (t >= 13.55) {
      sheet = 'pista'
      frame = 3
      size *= 0.89
    } else if (arc > 0.51 && lean > 0) {
      sheet = 'pista'
      frame = 1
      anchor = 0.336
      size *= 0.92
    } else if (t >= 12.94 || (t > 4.6 && t < 5.32) || lean < -0.54) {
      sheet = 'pista'
      frame = 2
      size *= 1.12
    } else if (t > 3.9 && t < 12.79 && sin(t * 4.5) > 0.1) {
      sheet = 'ciclo'
      frame = sin(t * 4.5) > 0.73 ? 3 : 2
    }
  } else if (t < 16.48) {
    sheet = 'voo'
    frame = t < 14.93 ? 0 : t < 15.27 ? 1 : 2
    spin = (1 - smooth(t, 14, 15.7)) * 0.21 + sin(r.age * 2.4) * 0.035
  } else if (t < 17.94) {
    sheet = 'troca'
    frame = r.pick
    spin = 0.09 * (1 - smooth(t, 16.48, 17.32))
  } else if (t < 19.84) {
    sheet = 'retorno'
    frame = r.pick + (t >= 19.38 ? 3 : 0)
    spin = 0.18 * sin((t - 17.94) * 3.9)
  } else if (arc > 0.43 || (t > 24.2 && t < 24.98)) {
    sheet = 'curva'
    frame = r.pick
    anchor = 0.428
    size *= 0.96
  } else if (t < 20.36 || (t > 26.55 && t < 27.38) || t >= 28.89) {
    sheet = 'curva'
    frame = 3 + r.pick
    size *= 1.07
  } else {
    sheet = 'troca'
    frame = 3 + r.pick
  }
  if (t >= 29.58) {
    sheet = 'troca'
    frame = r.pick
    spin = -0.04
    anchor = 0.5
  }
  const airHeight = lerp(0.304, 0.41, trick) + change * 0.052
  const h = Math.min(lerp(lerp(size, airHeight, fly), 0.395, final), aspect * (0.8 + 0.09 * change))
  const floating = 0.353 - 0.058 * trick + 0.133 * change + (reduced ? 0 : 0.006 * sin(r.age * 2.4))
  const y = lerp(lerp(tail - h * 0.5, floating, fly), 0.264, final)
  const roll = reduced ? 0 : lerp(lerp(-lean * 0.165 + bank(r.s) * 0.75, spin, fly), -0.04, final)
  return {
    tail,
    sheet,
    frame,
    anchor,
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
    pan: reduced ? 0 : clamp(lean, -1, 1) * 0.067 * (1 - fly),
  }
}

// Projection follows the board. The pose atlas never sets the chase camera height.
export const cameraRig = {
  distance: 8.75,
  height: 4.21,
  fov: 56,
  anticipation: 19,
  damping: 7.8,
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
    const speed = smooth(r.forward, 15, 21)
    const ahead = rig.anticipation + speed * 6
    const bend = Math.atan2(curve(s + ahead) - curve(s), ahead)
    const tangent = Math.atan2(curve(s + 4) - curve(s - 4), 8)
    const heading = lerp(tangent, bend, 0.54)
    const downhill = Math.atan2(grade(s - 4) - grade(s + ahead), ahead + 4)
    const target = Math.atan2(rig.height, rig.distance) + 0.58 * (downhill - 0.245)
    const k = this.last < 0 || s < this.last || s - this.last > 3 ? 1 : 1 - Math.exp(-dt * rig.damping)
    this.last = s
    this.yaw = lerp(this.yaw, heading, k)
    this.pitch = lerp(this.pitch, target, k)
    const yaw = this.yaw + v.pan * 0.38 + (reduced ? 0 : 0.085 * trick - 0.14 * change - 0.045 * fly)
    const launch = smooth(t, 13.6, 14.55) * (1 - smooth(t, 14.55, 15.72))
    const d =
      rig.distance +
      0.86 * speed -
      2.42 * begin -
      1.34 * edge -
      2.25 * fly -
      1.12 * change -
      1.09 * after +
      launch * 3.46
    const behind = s - Math.cos(yaw) * d
    const corridor = halfRoad(behind) - 2.1
    const tunnel = smooth(behind, 82, 99) * (1 - smooth(behind, 110, 125))
    const limit = lerp(corridor, 2.25, tunnel)
    const x = clamp(r.x - Math.sin(yaw) * d, curve(behind) - limit, curve(behind) + limit)
    const aim =
      lerp(this.pitch, 0.369, fly) -
      0.009 * begin -
      0.137 * edge -
      0.036 * launch +
      0.016 * after -
      0.066 * trick +
      0.062 * final
    const kick = reduced ? 0 : -rig.kick * r.impulse
    const roll = reduced ? 0 : rig.roll * r.steer - 0.16 * bank(s) + 0.036 * fly - 0.063 * change
    const fov = rig.fov + 4 * speed - 2.5 * begin - 4 * edge + 2 * fly - 7 * trick - 5 * change + 2 * after
    const tail = lerp(v.tail, v.y + v.h * 0.5, Math.max(fly, final))
    const angle = aim + Math.atan((tail * 2 - 1) * Math.tan((fov * PI) / 360))
    const rise = Math.hypot(r.x - x, s - behind) * Math.tan(angle)
    return {
      x,
      y: r.y + rise + kick,
      behind,
      aim,
      roll,
      fov,
      yaw: Math.atan2(r.x - x, s - behind),
      pan: -2 * v.pan + 0.08 * fly * (1 - trick),
    }
  }
}
