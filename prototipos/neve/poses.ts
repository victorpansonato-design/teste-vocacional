import { smooth, sin, PI } from './run.ts'
import type { shot, Folha } from './enquadramento.ts'
import type { Run } from './run.ts'

// Pixel bounds of the usable cels. Never sample neighbouring or rejected drawings.
export type Rect = [number, number, number, number]
export const frames: Record<Folha, (Rect | null)[]> = {
  partida: [[0, 0, 589, 860]],
  voo: [
    [138, 1, 660, 507],
    [870, 2, 1418, 498],
    [137, 513, 683, 1023],
    [893, 498, 1413, 1024],
  ],
  troca: [
    [18, 1, 502, 505],
    [531, 1, 1015, 505],
    [1041, 1, 1529, 505],
    [50, 507, 489, 1024],
    [562, 507, 1000, 1024],
    [1074, 507, 1513, 1024],
  ],
  retorno: [
    [52, 3, 515, 510],
    [549, 3, 1013, 510],
    [1050, 3, 1510, 510],
    [12, 523, 499, 1021],
    [507, 523, 997, 1021],
    [1009, 523, 1507, 1021],
  ],
}
// Front grab, rear grab and downhill. The deep fourth pose turns the board
// across the slope, so never swap to it during steering or at touchdown.
export const skins: Rect[][] = [
  [[43,4,602,621],[660,4,1232,623],[62,628,602,1252]],
  [[23,2,620,611],[639,3,1206,611],[47,629,565,1253]],
  [[37,0,605,619],[670,1,1221,624],[59,629,586,1253]],
  [[15,3,602,623],[640,0,1243,628],[42,625,596,1254]],
  [[34,1,617,622],[668,12,1238,626],[54,628,596,1254]],
]

// Width over height of a cel, the widest among the classic atlas and the skins
// that can stand in for it. Framing tests measure the silhouette with it.
export function proporcao(sheet: Folha, frame: number) {
  const ratio = ([l, t, r, b]: Rect) => (r - l) / (b - t)
  const rects = [frames[sheet][frame]!]
  if (sheet === 'troca' || sheet === 'retorno') for (const skin of skins) rects.push(skin[sheet === 'retorno' ? 1 : frame >= 3 ? 2 : 0])
  return Math.max(...rects.map(ratio))
}

// One move on the cue clock: whole turns of the cel about its centre (a flip as
// seen from the chase camera) or a tweak that leans out and comes back.
type Movimento = { de: number; ate: number; voltas?: number; tweak?: number }
// Each world jumps with its own personality. Camera values are offsets on the
// shared rig: orbita (yaw while hanging), mergulho (pitch in the air, lower is a
// lower, more heroic lens), holandes (dutch roll), lente (extra FOV), arco
// (screen lift from the lip to the peak), distancia, decolagem and pouso (take-off
// and touchdown punch), varredura (yaw sweep during the trick), lado (+1 right).
export const saltos = [
  {
    nome: 'Mortal das Luzes',
    // Vila: a festive backflip on the way up, a method tweak on the way down.
    movimentos: [{ de: 14.1, ate: 15.9, voltas: -1 }, { de: 17.02, ate: 18.72, tweak: 0.36 }] as Movimento[],
    orbita: 0.2, mergulho: 0.33, holandes: 0.04, lente: 0, arco: 0.13, distancia: 0, decolagem: 1, pouso: 1,
    varredura: 0.1, lado: 1,
  },
  {
    nome: 'Rodeo de Cristal',
    // Gruta: low lens under the vault, a hard tweak off the lip, a rodeo on the way down.
    movimentos: [{ de: 14.18, ate: 15.82, tweak: -0.42 }, { de: 16.96, ate: 18.86, voltas: 1 }] as Movimento[],
    orbita: -0.26, mergulho: 0.13, holandes: -0.085, lente: -3, arco: 0.155, distancia: -0.6, decolagem: 1.3, pouso: 1.35,
    varredura: -0.12, lado: -1,
  },
  {
    nome: 'Dupla Orbital',
    // Porto: weightless, a turn up and a second one down, the lens opens to the sky.
    movimentos: [{ de: 14.1, ate: 15.9, voltas: 1 }, { de: 16.96, ate: 18.9, voltas: 1 }] as Movimento[],
    orbita: 0.32, mergulho: 0.03, holandes: 0.09, lente: 7, arco: 0.17, distancia: 1.2, decolagem: 0.8, pouso: 0.6,
    varredura: 0.16, lado: 1,
  },
] as const
export const saltoDe = (r: Run) => saltos[r.chapter] ?? saltos[0]

// Angle of the current trick and how much room it needs. Each flip lands on a
// whole turn and each tweak returns to zero, so the value resets to 0 at its end
// with no visible step: a rotation by 2π leaves the cel where it was.
export function manobra(r: Run) {
  const t = r.t
  let angulo = 0,
    envelope = 0
  for (const m of saltoDe(r).movimentos) {
    // Room opens a little before the move and closes after it, on the same clock.
    // It closes before the held question, which keeps its own framing.
    envelope = Math.max(envelope, smooth(t, m.de - 0.3, m.de + 0.12) * (1 - smooth(t, m.ate - 0.3, m.ate + 0.06)))
    if (t <= m.de || t >= m.ate) continue
    // Slow pop, fast middle, spotted landing. The ascent runs on a fast air
    // clock (~1 s to the peak), so it takes the gentler cubic: under 2.1 turns/s.
    const p = (t - m.de) / (m.ate - m.de),
      e = m.ate <= 16 ? p * p * (3 - 2 * p) : p * p * p * (p * (p * 6 - 15) + 10)
    angulo += m.voltas ? 2 * PI * m.voltas * e : (m.tweak ?? 0) * sin(PI * e)
  }
  return { angulo, envelope }
}

// Continuous articulation for the approved ink cels. The drawings swap on hard
// cuts (no cross-fade, no double silhouette), so every rig value around them
// must be continuous: flex follows the eased flight envelope, not r.flying.
export function postura(r: Run, v: ReturnType<typeof shot>, reduced: boolean) {
  // Take-off fade starts on the lip: flight time runs ~1.8x faster after t=14.
  const air = Math.max(v.fly, smooth(r.t, 13.4, 14.25) * (1 - smooth(r.t, 18.42, 19.5)))
  const flex = reduced ? 0 : (1 - air) * (1 - v.final)
  const impact = smooth(r.impulse, 0, 0.6) * (1 - smooth(r.impulse, 0.6, 1))
  // Load before the lip, then the pop: read as a crouch that springs open.
  // Weighted by the remaining flex, so it fades with the rest of the rig.
  const carga = reduced ? 0 : smooth(r.t, 12.6, 13.5) * (1 - smooth(r.t, 13.5, 14.3))
  return { flex, impact, carga, bank: reduced ? 0 : v.lean }
}
// Hip drop of the rig in cel heights: carving pressure, ramp compression, the
// load before the lip and the touchdown absorb. Shared by the rig and its tests.
export function encolhe(r: Run, v: ReturnType<typeof shot>, k: ReturnType<typeof postura>) {
  return k.flex * (0.07 * v.pressure + 0.115 * (r.compression - r.impulse) + 0.135 * k.impact + 0.085 * k.carga)
}

// One roll curve across take-off, grab, choice, swap and landing. Each term fades
// in or out over the cut so the cel change never carries a rotation step.
export function giroNoAr(r: Run) {
  const t = r.t
  const lift = 0.21 * (1 - smooth(t, 14, 15.7))
  const sway = 0.035 * sin(r.age * 2.4) * (1 - smooth(t, 15.9, 16.48))
  const swap = 0.09 * smooth(t, 15.9, 16.48) * (1 - smooth(t, 16.48, 17.32))
  const back = t >= 17.94 ? 0.18 * sin((t - 17.94) * 3.9) * (1 - smooth(t, 18.9, 19.48)) : 0
  return lift + sway + swap + back
}
