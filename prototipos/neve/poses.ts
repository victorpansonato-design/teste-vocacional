import { smooth, sin } from './run.ts'
import type { shot } from './enquadramento.ts'
import type { Run } from './run.ts'

// Continuous articulation for the approved ink cels. The drawings swap on hard
// cuts (no cross-fade, no double silhouette), so every rig value around them
// must be continuous: flex follows the eased flight envelope, not r.flying.
export function postura(r: Run, v: ReturnType<typeof shot>, reduced: boolean) {
  // Take-off fade starts on the lip: flight time runs ~1.8x faster after t=14.
  const air = Math.max(v.fly, smooth(r.t, 13.4, 14.25) * (1 - smooth(r.t, 18.42, 19.5)))
  const flex = reduced ? 0 : (1 - air) * (1 - v.final)
  const impact = smooth(r.impulse, 0, 0.76) * (1 - smooth(r.impulse, 0.76, 1))
  return { flex, impact, bank: reduced ? 0 : v.lean }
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
