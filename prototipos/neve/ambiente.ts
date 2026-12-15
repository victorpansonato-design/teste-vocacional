import * as T from 'three'
import {
  type Run,
  curve,
  grade,
  road,
  surface,
  halfRoad,
  choices,
  clamp,
  smooth,
  abs,
  sin,
  cos,
  PI,
  land,
} from './run.ts'
import { texture, crown } from './paint.ts'

// A different rhythm and three inks for each choice on the ground.
const cores = [
  '#2185ff','#ff4b99','#883cdf', '#ed2169','#116cf0','#1dbaa4',
  '#b134fc','#ea3853','#f59507', '#087ebf','#ca306a','#674bfd',
  '#009c95','#ea367d','#ff831c',
].map(hex=>new T.Color(hex))
const timbres = [-1,0,1,-1,2,3,-1,4]
const sulco = new T.Color('#8193d6')

// Board groove. One ribbon per run, cut into the snow at the real contact
// point. It narrows on a hard edge, widens in a skid, fades with age and
// breaks cleanly in the air with collapsed (zero-area) joints.
export function rastro(scene: T.Scene) {
  const n = 220,
    spacing = 0.3
  const pos = new T.BufferAttribute(new Float32Array(n * 2 * 3), 3)
  const col = new T.BufferAttribute(new Float32Array(n * 2 * 4), 4)
  const strength = new Float32Array(n)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', pos)
  geo.setAttribute('color', col)
  const idx: number[] = []
  for (let i = 0; i < 2 * (n - 1); i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  geo.setIndex(idx)
  const groove = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: '#ffffff',
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
  groove.frustumCulled = false
  groove.renderOrder = -1
  scene.add(groove)
  let count = 0,
    last = -1,
    gap = false,
    lastPoint = new T.Vector3()
  const push = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: number, cor = sulco) => {
    pos.array.copyWithin(6, 0, -6)
    col.array.copyWithin(8, 0, -8)
    strength.copyWithin(1, 0, -1)
    pos.setXYZ(0, x0, y0, z0)
    pos.setXYZ(1, x1, y1, z1)
    strength[0] = k
    for (let i=0;i<2;i++) col.setXYZW(i,cor.r,cor.g,cor.b,k)
    count = Math.min(n, count + 1)
  }
  return (r: Run) => {
    const s = r.s
    if (r.t === 0 || s < last - 0.5) {
      count = 0
      last = -1
      gap = false
    }
    const grounded = !r.flying && r.jump < 0.1 && !r.done
    if (!grounded) {
      if (count) gap = true
    } else if (last < 0 || s - last >= spacing) {
      // Heading on the ground: piste tangent plus the rider's own lateral motion.
      const slope = (r.center(s + 0.5) - r.center(s - 0.5)) + r.velocity / Math.max(1, r.forward)
      const len = Math.hypot(1, slope)
      const lx = 1 / len,
        lz = slope / len
      const edge = abs(r.edge)
      const timbre = timbres[Math.floor(r.assinatura / 3)] ?? -1
      const faixa = cores[timbre*3 + r.assinatura % 3]
      const pulso = timbre === 0 ? .5+.5*sin(s*3) :
        timbre === 1 ? Number(s%3 > 1) :
        timbre === 2 ? Math.abs(sin(s*2)) :
        timbre === 3 ? .5+.5*sin(s*1.2) : .72+.28*cos(s*4)
      const half = (faixa ? .04 + .073 * pulso : 0) + 0.075 + 0.075 * (1 - edge) + 0.11 * r.braking + 0.05 * r.impulse
      const rail = (side: number) => {
        const dx = side * half * lx,
          ds = -side * half * lz
        return [r.x + dx, surface(s + ds, r.offset + dx) + 0.028, -(s + ds)]
      }
      const [ax, ay, az] = rail(-1),
        [bx, by, bz] = rail(1)
      const k = clamp(0.3 + 0.32 * edge + 0.3 * r.braking + 0.25 * r.impulse, 0, 0.8)
      if (gap) {
        // Zero-area joints: no ribbon is drawn across the jump.
        push(lastPoint.x, lastPoint.y, lastPoint.z, lastPoint.x, lastPoint.y, lastPoint.z, 0)
        const cx = (ax + bx) / 2,
          cy = (ay + by) / 2,
          cz = (az + bz) / 2
        push(cx, cy, cz, cx, cy, cz, 0)
        gap = false
      }
      push(ax, ay, az, bx, by, bz, faixa ? .36 + .25 * pulso : k, faixa)
      lastPoint.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)
      last = s
    }
    groove.material.opacity = r.passagem ? 1 : 1 - smooth(r.t, 28.8, 29.9)
    for (let i = 0; i < count; i++) {
      const fade = (1 - i / n) ** 1.35 * smooth(i, 0, 3)
      const a = strength[i] * fade
      for (const j of [0, 1]) col.setW(2 * i + j, a)
    }
    pos.needsUpdate = col.needsUpdate = true
    geo.setDrawRange(0, Math.max(0, count - 1) * 6)
  }
}

const unitBox = new T.BoxGeometry()
const lampSphere = new T.SphereGeometry(1, 12, 10)

// Village checkpoint. A real gate across the piste after the landing. It stands
// unlit while the question waits, takes the chosen colour when the choice is
// made and pulses once as Lia rides through it. No rule or score depends on it.
export const gateS = land + 22
export function marco(scene: T.Scene, glow: T.Texture) {
  const s = gateS,
    cx = curve(s),
    gy = grade(s),
    span = halfRoad(s) + 0.95
  const group = new T.Group()
  scene.add(group)
  const navy = new T.MeshLambertMaterial({ color: '#1c3f9f' })
  const gold = new T.MeshLambertMaterial({ color: '#ffb514' })
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const o = new T.Mesh(unitBox, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    group.add(o)
    return o
  }
  const top = gy + 7.85
  for (const side of [-1, 1]) {
    const x = cx + side * span,
      base = road(s, side * span)
    box(navy, x, (base + top) / 2, -s, 0.62, top - base, 0.62)
    box(gold, x, top + 0.2, -s, 0.86, 0.26, 0.86)
    box(gold, x, base + 0.15, -s, 0.82, 0.3, 0.82)
  }
  box(navy, cx, top - 0.3, -s, span * 2 + 0.6, 0.62, 0.42)
  box(gold, cx, top - 0.66, -s + 0.02, span * 2 + 0.2, 0.09, 0.46)
  const emblem = new T.Mesh(
    new T.CircleGeometry(0.95, 40),
    new T.MeshBasicMaterial({
      map: texture(256, 256, (c) => {
        c.fillStyle = '#163689'
        c.beginPath()
        c.arc(128, 128, 126, 0, 2 * PI)
        c.fill()
        c.strokeStyle = '#ffc21c'
        c.lineWidth = 12
        c.beginPath()
        c.arc(128, 128, 114, 0, 2 * PI)
        c.stroke()
        crown(c, 128, 134, 1.75)
      }),
    }),
  )
  emblem.position.set(cx, top - 0.15, -s + 0.33)
  group.add(emblem)
  // Lanterns hang under the beam; their glow is the part that changes.
  const lampOff = new T.Color('#59648d')
  const lampMat = new T.MeshBasicMaterial({ color: lampOff })
  const halos: T.Sprite[] = []
  const lamps = 11
  for (let i = 0; i < lamps; i++) {
    const u = i / (lamps - 1) - 0.5
    const x = cx + u * span * 1.75,
      y = top - 1.25 - 0.18 * cos(u * PI * 2)
    box(navy, x, (y + top - 0.6) / 2, -s, 0.03, top - 0.6 - y, 0.03)
    const lamp = new T.Mesh(lampSphere, lampMat)
    lamp.position.set(x, y, -s)
    lamp.scale.set(0.24, 0.32, 0.24)
    group.add(lamp)
    const halo = new T.Sprite(
      new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    )
    halo.position.set(x, y, -s + 0.2)
    group.add(halo)
    halos.push(halo)
  }
  // Light curtain: a soft ring that sweeps through the gate on the pass.
  const ring = new T.Mesh(
    new T.RingGeometry(0.9, 1, 64),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  ring.position.set(cx, gy + 3.6, -s)
  ring.visible = false
  group.add(ring)
  let pulse = 0,
    passed = false,
    lastAge = 0
  const on = new T.Color()
  return (r: Run) => {
    const dt = clamp(r.age - lastAge, 0, 0.1)
    lastAge = r.age
    group.visible = abs(r.s - s) < 190
    if (!group.visible) return
    if (r.s < s - 1 || r.t === 0) passed = false
    if (!passed && r.s >= s) {
      passed = true
      pulse = r.pick >= 0 ? 1 : 0
    }
    pulse = Math.max(0, pulse - dt * 0.9)
    const lit = r.pick >= 0 ? smooth(r.change, 0.05, 1) : 0
    const choice = choices[Math.max(0, r.pick)]
    on.set(choice.light)
    lampMat.color.copy(lampOff).lerp(on, lit)
    halos.forEach((h, i) => {
      const twinkle = 0.88 + 0.12 * sin(r.age * 5 + i * 1.7)
      const size = (1.5 + 1.3 * pulse) * twinkle * lit
      h.visible = size > 0.02
      h.scale.set(size, size, 1)
      h.material.color.set(choice.color)
    })
    ring.visible = pulse > 0.01
    if (ring.visible) {
      const k = 1 - pulse
      ring.scale.setScalar(2.4 + 5.5 * k)
      const m = ring.material as T.MeshBasicMaterial
      m.color.set(choice.light)
      m.opacity = pulse * pulse * 0.6
    }
  }
}
// Speed lines. Thin world-fixed streaks around the rider that stream past the
// camera above cruising speed. They fade out for the question, slow motion,
// the finish and reduced-motion preference.
export function vento(scene: T.Scene) {
  const n = 42
  const pos = new T.BufferAttribute(new Float32Array(n * 2 * 3), 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', pos)
  const mat = new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })
  const lines = new T.LineSegments(geo, mat)
  lines.frustumCulled = false
  scene.add(lines)
  const seeds = Array.from({ length: n }, (_, i) => ({ s: -1, x: 0, y: 0, k: (i * 0.618) % 1 }))
  let rnd = 77
  const rand = () => (rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0) / 4294967296
  function spawn(p: (typeof seeds)[number], s: number, spread: boolean) {
    p.s = s + (spread ? -6 + rand() * 40 : 26 + rand() * 14)
    const side = rand() < 0.5 ? -1 : 1
    p.x = side * (1.6 + rand() * 6.5)
    p.y = 0.4 + rand() * 4.6
  }
  return (r: Run, reduced: boolean) => {
    const s = r.s
    const strength =
      reduced || r.waiting || r.done ? 0 : smooth(r.forward, 27, 38) * (1 - r.focus) * (r.passagem ? 1 : 1 - smooth(r.t, 27, 29))
    const surge = r.turbo * (1 - smooth(r.t, 13.5, 14) + smooth(r.t, 19.5, 20))
    mat.opacity += ((0.18 + 0.38 * surge) * strength - mat.opacity) * 0.12
    lines.visible = mat.opacity > 0.004
    if (!lines.visible) {
      for (const p of seeds) p.s = -1
      return
    }
    const length = 0.8 + r.forward * 0.075 + 2.6 * surge
    seeds.forEach((p, i) => {
      if (p.s < 0 || p.s < s - 9 || p.s > s + 60) spawn(p, s, p.s < 0)
      const x = r.center(p.s) + p.x,
        y = road(p.s, clamp(p.x, -halfRoad(p.s), halfRoad(p.s))) + p.y
      const tail = p.s - length
      pos.setXYZ(2 * i, x, y, -p.s)
      pos.setXYZ(2 * i + 1, r.center(tail) + p.x, y + grade(tail) - grade(p.s), -tail)
    })
    pos.needsUpdate = true
  }
}
