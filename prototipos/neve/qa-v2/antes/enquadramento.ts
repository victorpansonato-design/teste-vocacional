import { smooth, lerp, sin, abs, clamp, Run } from './run.ts'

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
  const lean = r.steer * 0.81 + sin(r.s * 0.034) * 0.17
  const arc = abs(lean)
  let sheet: Folha = 'partida',
    frame = 0
  const tail = 0.719 + 0.082 * begin + 0.045 * edge + 0.045 * after
  let size = 0.188 + 0.119 * begin + 0.051 * edge + 0.056 * after + 0.008 * sin(t * 3.6)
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
  const roll = reduced ? 0 : lerp(lerp(-lean * 0.18 + 0.025 * sin(t * 4.2), spin, fly), -0.04, final)
  return {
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
