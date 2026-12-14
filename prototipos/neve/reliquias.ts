import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { shot } from './enquadramento.ts'
import { type Run, clamp, smooth, lerp, sin, cos, PI } from './run.ts'

// Mini companions earned with the choice. Real meshes in the same scene: cel
// shading from the scene lights plus an ink contour (normal-extruded back faces).
// Each companion is 3 to 4 merged, vertex-coloured meshes (6 to 8 draw calls).
// They appear while Lia transforms and then float beside her, never over her.

const START = 16.48,
  SETTLE = 17.94
const INK = '#1b1640'

type Part = T.BufferGeometry
function paint(geo: Part, color: string) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  if (g.getAttribute('uv1')) g.deleteAttribute('uv1')
  const c = new T.Color(color)
  const n = g.attributes.position.count
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new T.BufferAttribute(data, 3))
  return g
}
const place = (
  geo: Part,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = sx,
  sz = sx,
) =>
  geo.applyMatrix4(
    new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(sx, sy, sz),
    ),
  )
const merge = (parts: Part[]) => mergeGeometries(parts)!

function toonRamp() {
  const t = new T.DataTexture(new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1)
  t.minFilter = t.magFilter = T.NearestFilter
  t.needsUpdate = true
  return t
}
function inkMaterial(width: number) {
  const m = new T.MeshBasicMaterial({ color: INK, side: T.BackSide, fog: false })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `vec3 transformed = position + normal * ${width.toFixed(4)};`,
    )
  }
  return m
}

const sphere = (r: number, w = 18, h = 12) => new T.SphereGeometry(r, w, h)
const cyl = (r0: number, r1: number, h: number, seg = 14) => new T.CylinderGeometry(r0, r1, h, seg)
const torus = (r: number, tube: number, arc = 2 * PI, seg = 28) => new T.TorusGeometry(r, tube, 8, seg, arc)
const rbox = (w: number, h: number, d: number, rad = 0.05) => new RoundedBoxGeometry(w, h, d, 3, rad)

// Eye pair: white almond, dark pupil, sparkle. Drawn unlit so they stay crisp.
function eyes(spread: number, size: number, iris = '#1a1840', white = '#ffffff') {
  const parts: Part[] = []
  for (const side of [-1, 1]) {
    parts.push(paint(place(sphere(size, 14, 10), side * spread, 0, 0, 0, 0, 0, 1, 1.25, 0.45), white))
    parts.push(paint(place(sphere(size * 0.62, 12, 8), side * spread, -size * 0.12, size * 0.32, 0, 0, 0, 1, 1.2, 0.4), iris))
    parts.push(paint(place(sphere(size * 0.22, 8, 6), side * spread + size * 0.18, size * 0.28, size * 0.5), '#ffffff'))
  }
  return merge(parts)
}

type Kit = {
  body: Part
  eyes: Part
  eyesAt: T.Vector3
  eyesTurn?: number
  extra: { geo: Part; at: T.Vector3 }[]
  animate: (parts: T.Object3D[], age: number, reduced: boolean) => void
}

// 0 · Circuito solar: orange mini drone with headset, visor, cyan eyes, rotors.
function drone(): Kit {
  const orange = '#ff7a1c',
    navy = '#26306e',
    gold = '#ffcf3a'
  const body = merge([
    paint(place(sphere(0.42, 22, 16), 0, 0, 0, 0, 0, 0, 1, 0.84, 0.92), orange),
    paint(place(sphere(0.3, 16, 10), 0, -0.17, 0.02, 0, 0, 0, 1, 0.55, 0.9), '#ffb347'),
    paint(place(rbox(0.66, 0.27, 0.2, 0.09), 0, 0.04, 0.3), navy),
    // Headset: band over the top, gold ear cups and a small boom mic.
    paint(place(torus(0.42, 0.038, PI, 24), 0, 0.02, 0), navy),
    ...[-1, 1].map((s) => paint(place(cyl(0.13, 0.13, 0.11, 18), s * 0.42, 0.02, 0, 0, 0, PI / 2), gold)),
    paint(place(cyl(0.022, 0.022, 0.34, 8), -0.36, -0.12, 0.2, 0.9, 0, 0.35), navy),
    paint(place(sphere(0.055, 10, 8), -0.27, -0.2, 0.35), gold),
    // Rotor arms and hubs.
    ...[-1, 1].map((s) => paint(place(cyl(0.03, 0.03, 0.36, 8), s * 0.6, 0.22, -0.02, 0, 0, PI / 2), navy)),
    ...[-1, 1].map((s) => paint(place(cyl(0.065, 0.075, 0.08, 12), s * 0.78, 0.25, -0.02), gold)),
    // Sun badge on the belly.
    paint(place(cyl(0.085, 0.085, 0.03, 16), 0, -0.2, 0.36, PI / 2.6), gold),
  ])
  const blade = () =>
    merge([
      paint(place(rbox(0.5, 0.02, 0.09, 0.01)), '#fff4c8'),
      paint(place(rbox(0.09, 0.02, 0.5, 0.01)), '#fff4c8'),
      paint(sphere(0.035, 8, 6), navy),
    ])
  return {
    body,
    eyes: eyes(0.13, 0.068, '#05414f', '#5ff6ff'),
    eyesAt: new T.Vector3(0, 0.04, 0.41),
    extra: [-1, 1].map((s) => ({ geo: blade(), at: new T.Vector3(s * 0.78, 0.31, -0.02) })),
    animate: (parts, age, reduced) => {
      const spin = age * (reduced ? 6 : 31)
      parts[0].rotation.y = spin
      parts[1].rotation.y = -spin
    },
  }
}

// 1 · Ateliê neon: pink palette with multicolour paint drops and a brush.
function palette(): Kit {
  const shape = new T.Shape()
  shape.absellipse(0, 0, 0.5, 0.38, 0, 2 * PI, false, 0)
  const thumb = new T.Path()
  thumb.absellipse(-0.27, -0.12, 0.085, 0.07, 0, 2 * PI, true, 0)
  shape.holes.push(thumb)
  const board = new T.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 28,
  })
  board.translate(0, 0, -0.035)
  const blobs: [number, number, string][] = [
    [-0.05, 0.24, '#33e2ff'],
    [0.18, 0.2, '#ffe23c'],
    [0.33, 0.04, '#8b4dff'],
    [0.3, -0.18, '#5dff83'],
    [0.08, -0.26, '#ff8a2a'],
  ]
  const body = merge([
    paint(board, '#ff5cb4'),
    ...blobs.map(([x, y, c]) => paint(place(sphere(0.075, 12, 8), x, y, 0.075, 0, 0, 0, 1, 1, 0.45), c)),
  ])
  const drop = (c: string, x: number, y: number, z: number, s: number) => [
    paint(place(sphere(0.06, 10, 8), x, y, z, 0, 0, 0, s), c),
    paint(place(cyl(0, 0.058, 0.1, 10), x, y + 0.075 * s, z, 0, 0, 0, s), c),
  ]
  const drops = merge([
    ...drop('#33e2ff', -0.55, 0.32, 0.05, 1),
    ...drop('#ffe23c', 0.6, 0.38, -0.05, 0.85),
    ...drop('#8b4dff', 0.05, 0.56, 0.02, 0.75),
  ])
  const brush = merge([
    paint(place(cyl(0.028, 0.034, 0.5, 10), 0, -0.05, 0), '#ffcf3a'),
    paint(place(cyl(0.04, 0.034, 0.09, 10), 0, 0.24, 0), '#c9d4ff'),
    paint(place(cyl(0.045, 0.012, 0.16, 10), 0, 0.36, 0), '#ff2f92'),
  ])
  return {
    body,
    eyes: merge([
      eyes(0.12, 0.07),
      paint(place(torus(0.075, 0.016, PI, 12), 0.01, -0.13, 0, 0, 0, PI), '#1a1840'),
    ]),
    eyesAt: new T.Vector3(-0.04, 0.0, 0.09),
    extra: [
      { geo: drops, at: new T.Vector3(0, 0, 0) },
      { geo: brush, at: new T.Vector3(0.42, 0.06, 0.12) },
    ],
    animate: (parts, age, reduced) => {
      const k = reduced ? 0.25 : 1
      parts[0].rotation.y = sin(age * 1.3) * 0.35 * k
      parts[0].position.y = sin(age * 2.6) * 0.04 * k
      parts[1].rotation.set(0.25, 0, -0.55 + sin(age * 4.2) * 0.32 * k)
    },
  }
}

// 2 · Órbita do saber: open turquoise book with a little planet and gold ring.
function book(): Kit {
  const teal = '#18c4bd',
    cream = '#fff6dc'
  const half = (side: number) => [
    paint(place(rbox(0.46, 0.06, 0.6, 0.025), side * 0.24, 0, 0, 0, 0, side * 0.32), teal),
    paint(place(rbox(0.42, 0.07, 0.54, 0.02), side * 0.22, 0.055, 0, 0, 0, side * 0.32), cream),
  ]
  const body = merge([
    ...half(-1),
    ...half(1),
    paint(place(cyl(0.05, 0.05, 0.6, 12), 0, -0.07, 0, PI / 2), '#0e8f8a'),
    // Ribbon bookmark and a few ink lines on the pages.
    paint(place(rbox(0.05, 0.012, 0.36, 0.005), 0.02, 0.04, 0.36, 0.5), '#ffcf3a'),
    ...[-1, 1].flatMap((side) =>
      [-0.12, 0, 0.12].map((z) =>
        paint(place(rbox(0.26, 0.008, 0.022, 0.004), side * 0.26, 0.105, z - 0.06, 0, 0, side * 0.32), '#9fb3ff'),
      ),
    ),
  ])
  const planet = merge([
    paint(sphere(0.17, 20, 14), '#ff9a3c'),
    paint(place(torus(0.17, 0.035, 2 * PI, 22), 0, 0.02, 0, PI / 2), '#ff6a2c'),
    paint(place(torus(0.27, 0.022, 2 * PI, 36), 0, 0, 0, PI / 2 - 0.42, 0, 0.2), '#ffc531'),
  ])
  return {
    body,
    eyes: merge([
      eyes(0.11, 0.06),
      paint(place(torus(0.06, 0.014, PI, 12), 0, -0.11, 0, 0, 0, PI), '#1a1840'),
    ]),
    eyesAt: new T.Vector3(0, 0.1, 0.08),
    eyesTurn: -PI / 2,
    extra: [{ geo: planet, at: new T.Vector3(0, 0.5, 0) }],
    animate: (parts, age, reduced) => {
      const k = reduced ? 0.2 : 1
      const a = age * 1.6 * k
      parts[0].position.set(sin(a) * 0.16, 0.54 + 0.05 * sin(age * 2.4) * k, -.22 + cos(a) * .06)
      parts[0].rotation.y = age * 2.2 * k
    },
  }
}

export function montarParceiros(scene: T.Scene) {
  const ramp = toonRamp()
  const toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp })
  const ink = inkMaterial(0.028)
  const flat = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
  const build = (kit: Kit, tilt: T.Euler) => {
    const root = new T.Group()
    const pivot = new T.Group()
    pivot.rotation.copy(tilt)
    root.add(pivot)
    const add = (geo: Part, mat: T.Material, parent: T.Object3D) => {
      const m = new T.Mesh(geo, mat)
      m.renderOrder = 14
      parent.add(m)
      return m
    }
    add(kit.body, toon, pivot)
    add(kit.body, ink, pivot)
    const eye = add(kit.eyes, flat, pivot)
    eye.position.copy(kit.eyesAt)
    eye.rotation.x = kit.eyesTurn ?? 0
    const parts = kit.extra.map(({ geo, at }) => {
      const g = new T.Group()
      g.position.copy(at)
      add(geo, toon, g)
      add(geo, ink, g)
      pivot.add(g)
      return g
    })
    root.visible = false
    scene.add(root)
    return { root, pivot, eye, parts, animate: kit.animate }
  }
  return [
    build(drone(), new T.Euler(0.12, 0, 0)),
    build(palette(), new T.Euler(-0.15, 0.25, 0.12)),
    build(book(), new T.Euler(0.95, 0, 0)),
  ]
}
export function criarReliquias(crew: ReturnType<typeof montarParceiros>) {
  const contact = new T.Vector3(),
    local = new T.Vector3()
  const slot = new T.Vector2(),
    eased = new T.Vector2(),
    from = new T.Vector2(),
    aim = new T.Vector2()
  let lastAge = -1,
    ready = false
  const side = 1

  return (r: Run, cam: T.PerspectiveCamera, view: ReturnType<typeof shot>, reduced: boolean) => {
    const inherited = r.t < 13.65 && r.heranca >= 0
    const kit = inherited ? r.heranca : r.pick
    const active = inherited || (r.pick >= 0 && r.t >= START)
    crew.forEach((c, i) => (c.root.visible = active && i === kit))
    if (!active) {
      ready = false
      lastAge = -1
      return
    }
    const c = crew[kit]
    const dt = lastAge < 0 ? 0 : clamp(r.age - lastAge, 0, 0.1)
    lastAge = r.age
    // Lia's screen box from the board contact and the shot's height and centre.
    contact.set(r.x, r.y, -r.s).project(cam)
    const h = view.h,
      centre = 1 - 2 * view.y
    const top = centre + h,
      bottom = centre - h
    const halfWide = (0.44 * 2 * h) / cam.aspect
    const air = Math.max(view.fly, view.final)
    const size = lerp(0.055, 0.067, air) * (kit === 0 ? .88 : 1)
    const sizeX = (size * 2) / cam.aspect
    // Always on Lia's right: shoulder height on the snow, by the lower edge of
    // her figure in the air. When her figure fills the width (the final pose),
    // drop below her board instead of crossing over her.
    let x = contact.x + halfWide + sizeX * 0.9
    let y = lerp(top - 0.68 * (top - bottom), bottom + 0.2 * (top - bottom), air)
    const room = smooth(x, 0.72, 0.9)
    x = clamp(x, 0.34, 0.74)
    y = lerp(y, bottom - size * 1.4, room * air)
    y = lerp(y, 0.28, view.final)
    y = clamp(y, -0.62, 0.6)
    slot.set(x, y)
    // Entrance: from Lia's edge, small and spinning, out to the slot.
    const e = inherited ? 1 - smooth(r.t, 12.95, 13.65) : smooth(r.t, START, SETTLE)
    from.set(contact.x + side * halfWide * 0.9, (top + bottom) / 2)
    const target = aim.copy(slot).lerp(from, 1 - e)
    if (!ready) {
      eased.copy(target)
      ready = true
    }
    eased.lerp(target, e < 1 ? 1 : 1 - Math.exp(-dt * (6 + view.final * 14)))
    // Back to world space at a depth in front of Lia, so snow never hides it.
    local.copy(contact).unproject(cam).applyMatrix4(cam.matrixWorldInverse)
    const depth = clamp(-local.z * 0.6, 2, 14)
    const p = cam.projectionMatrix.elements
    const bob = reduced ? 0 : 0.012 * sin(r.age * 2.3 + kit)
    local.set(((eased.x + p[8]) * depth) / p[0], ((eased.y + bob) * depth) / p[5], -depth)
    c.root.position.copy(local.applyMatrix4(cam.matrixWorld))
    const pop = reduced ? e : e < 1 ? Math.min(1.12, 1.7 * e) - Math.max(0, e - 0.66) * 0.35 : 1
    const scale = ((size * 2 * depth) / p[5] / 1.15) * Math.max(0.001, pop)
    c.root.scale.setScalar(scale)
    // Faces the camera with a slow sway; enters with a full 3D spin.
    c.root.quaternion.copy(cam.quaternion)
    const spin = reduced || inherited ? 0 : (1 - smooth(r.t, START, 17.55)) ** 2 * 2 * PI
    const sway = reduced ? 0 : 0.32 * sin(r.age * 1.1 + kit)
    c.root.rotateY(spin + sway - side * 0.35)
    c.root.rotateZ(reduced ? 0 : 0.08 * sin(r.age * 1.7))
    // Blink every few seconds.
    const blink = reduced ? 1 : 1 - 0.9 * smooth(0.12 - Math.abs(((r.age + kit) % 3.4) - 0.12), 0, 0.12)
    c.eye.scale.set(1, blink, 1)
    c.animate(c.parts, r.age, reduced)
  }
}
