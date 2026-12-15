import * as T from 'three'
import { atlasDepth } from './neve.ts'
import { caverns } from './luz.ts'
import { seedRandom } from './paint.ts'
import { curve, grade, road, halfRoad, finish, sin, cos, PI, type Run } from './run.ts'
import { polarSky } from './serra.ts'

const V = T.Vector3
const up = new V(0, 1, 0)
const tau = PI * 2
const randFor = (s: number) => seedRandom(317 + Math.floor(s * 100))
function course(chapter: number) {
  const center = (s: number) => curve(s, chapter)
  const shoulder = (s: number, offset = 0) => new V(center(s) + offset, road(s, offset), -s)
  return { center, shoulder, ...shadowMap() }
}
type Course = ReturnType<typeof course>

// Bake the light on static facets once. All the coloured surfaces in a section
// share one draw, including snow caps, trims and emissive faces.
class Batch {
  xyz: number[] = []
  rgb: number[] = []
  indices: number[] = []
  palette = new Map<number, T.Color>()
  vertex(p: T.Vector3, paint: number | T.Color, power = 1) {
    this.xyz.push(p.x, p.y, p.z)
    let c = typeof paint === 'number' ? this.palette.get(paint) : paint
    if (!c) {
      c = new T.Color(paint)
      this.palette.set(c.getHex(), c)
    }
    this.rgb.push(c.r * power, c.g * power, c.b * power)
  }
  quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, low: number, high = low, power = 1) {
    const i = this.xyz.length / 3
    this.vertex(a, low, power)
    this.vertex(b, low, power)
    this.vertex(c, high, power)
    this.vertex(d, high, power)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // The end circles may differ in radius and colour. A zero radius closes the tip.
  tube(a: T.Vector3, b: T.Vector3, base: number, tip: number, low: number, high = low, n = 8, shine = false) {
    const axis = b.clone().sub(a).normalize()
    const u = new V(1, 0, 0)
    if (Math.abs(axis.x) > 0.93) u.copy(up)
    const v = new V().crossVectors(axis, u).normalize()
    u.crossVectors(v, axis)
    const radial = new V()
    const ring = (p: T.Vector3, radius: number) => p.clone().addScaledVector(radial, radius)
    let left = ring(a, 0),
      right = ring(b, 0)
    for (let j = 0; j <= n; j++) {
      const theta = (tau * j) / n
      radial.copy(u).multiplyScalar(cos(theta)).addScaledVector(v, sin(theta))
      const bottom = ring(a, base),
        top = ring(b, tip)
      const power = shine ? 1 : 0.73 + 0.27 * sin(theta - 0.95)
      if (j) this.quad(left, bottom, top, right, low, high, power)
      left = bottom
      right = top
    }
  }
  geometry() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    geo.setIndex(this.indices)
    return geo
  }
}

function crystal(b: Batch, foot: T.Vector3, h: number, width: number, lean: number, violet = false) {
  const rand = randFor(foot.x + foot.z)
  const root = foot.clone()
  const tip = root.clone().add(new V(lean * h, h, h * (rand() - 0.5) * 0.24))
  const base = violet ? 0x392681 : 0x174ba9
  const bright = violet ? 0xfeceff : 0x9afffe
  const tint = violet ? 0xab69ff : 0x0dcdf7
  const angle = rand() * PI
  const side = (j: number, r: number, t: number) => {
    const theta = angle + (j * tau) / 6
    return root
      .clone()
      .lerp(tip, t)
      .add(new V(cos(theta) * r * width, 0, sin(theta) * r * width))
  }
  for (let j = 0; j < 6; j++) {
    const light = 0.56 + 0.47 * rand()
    const a = side(j, 1, 0),
      d = side(j, 0.76, 0.76)
    const c = side(j + 1, 0.76, 0.76),
      p = side(j + 1, 1, 0)
    const facet = j % 3 === 0 ? bright : tint
    b.quad(a, p, c, d, base, facet, light)
    b.quad(d, c, tip, tip, facet, 0xf6ffff, 1.04)
    // Narrow polished edge and a slanted internal fracture.
    b.quad(
      side(j, 1.009, 0),
      side(j, 1.009, 0).lerp(p, 0.04),
      side(j, 0.77, 0.76).lerp(c, 0.04),
      side(j, 0.77, 0.76),
      tint,
      0xffffff,
    )
    if (j % 2) {
      const cut = side(j + 1, 0.834, 0.55)
      b.quad(side(j, 0.95, 0.24), cut, cut, side(j + 1, 0.767, 0.76), base, bright, 0.87)
    }
  }
}

// Draw a soft footprint per outcrop and building in the snow shader's XZ atlas.
function shadowMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = atlasDepth * 4
  const ctx = canvas.getContext('2d')!
  const mask = new T.CanvasTexture(canvas)
  mask.flipY = false
  function cast(p: T.Vector3, w: number, d: number, amount = 0.88) {
    ctx.setTransform(4 * w, 0, 0, 4 * d, (p.x + 32) * 4, (16 - p.z) * 4)
    const grad = ctx.createRadialGradient(0, 0, 0.22, 0, 0, 1)
    grad.addColorStop(0, `rgba(0,0,0,${amount})`)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(-1, -1, 2, 2)
  }
  return { mask, cast }
}
type Cast = ReturnType<typeof shadowMap>['cast']

function canyon(b: Batch, start: number, end: number, { cast, shoulder }: Course) {
  const rand = randFor(start)
  for (const side of [-1, 1]) {
    for (let s = start; s < end; s += 5 + rand() * 5) {
      const distance = halfRoad(s)
      const clearing = s > 200 && s < 284
      const offset = side * (distance + 9 + 9 * rand() + (clearing ? 13 : 0))
      const rock = shoulder(s, offset)
      const h = (clearing ? 4 : 10) + 13 * rand()
      const top = rock.clone().add(new V(side * (rand() - 0.5) * 3, h, 0))
      const w = 4 + rand() * 3
      const ledge = rock.clone().lerp(top, 0.65)
      const cap = top.clone().add(new V(side * 1.2, 1.8, 0.65))
      b.tube(rock.clone().addScaledVector(up, -6), ledge, w * 1.09, w * 0.86, 0x241259, 0x376ab1, 7)
      b.tube(ledge, top, w * 0.86, w * 0.55, 0x386ab1, 0x77c5f7, 7)
      b.tube(top, cap, w * 0.57, w * 0.4, 0x80cbea, 0xedffff, 7)
      b.tube(cap, cap.clone().addScaledVector(up, 1.6), w * 0.4, 0, 0xf6ffff, 0xffffff, 7)
      const spur = rock.clone().add(new V(-side * w * 0.66, -3, w * 0.35))
      crystal(b, spur, h * 0.71, w * 0.48, side * 0.15)
      crystal(b, cap.clone().addScaledVector(up, -1.3), h * 0.57, w * 0.31, side * 0.23, true)
      if (side < 0) cast(rock.clone().add(new V(h * 0.6, 0, -3)), h * 0.92, 6, 0.41)
      if (clearing && rand() < 0.58) continue
      const giant = rand() > 0.61
      const height = giant ? 12 + rand() * 10 : 3 + rand() * 6
      const base = side * (distance + (giant ? 4.3 : 2.5) + rand() * 3)
      const p = shoulder(s, base)
      cast(p, 6, 3)
      for (let j = -1; j <= 1; j++) {
        const q = shoulder(s + j * 1.16, base + j * 0.46)
        q.y -= 1.45
        crystal(
          b,
          q,
          height * (j === 0 ? 1 : 0.49) + 1.5,
          (j === 0 ? 1 : 0.52) * (0.75 + height * 0.077),
          j * 0.22 + side * 0.12,
          rand() < 0.21,
        )
      }
    }
  }
}

// Fold one continuous shell along the centreline. The two lips are closed
// with a contrasting ice band. Even the longest icicles end above the chase camera.
function vault(b: Batch, start: number, end: number, { cast, shoulder, center }: Course) {
  const rand = randFor(start + 1)
  const rows = Math.ceil((end - start) / 4)
  let last: T.Vector3[] = []
  for (let i = 0; i <= rows; i++) {
    const s = start + ((end - start) * i) / rows
    const span = halfRoad(s) + 3
    const roof: T.Vector3[] = []
    const edge = i === 0 || i === rows
    const height = 10.6 + rand() * 2.3
    for (let j = 0; j <= 12; j++) {
      const angle = (PI * j) / 12
      const off = (span + rand() * 1.4) * cos(angle)
      const y = grade(s) + (j === 0 || j === 12 ? -4 : 5.1 + height * 0.53 * sin(angle) + rand() * 1.3)
      const p = new V(center(s) + off, y, -s)
      roof.push(p)
      if (j) {
        const prev = roof[j - 1]
        if (i)
          b.quad(
            last[j - 1],
            last[j],
            p,
            prev,
            0x274194,
            rand() > 0.45 ? 0x269cd0 : 0x4653b7,
            0.45 + rand() * 0.55,
          )
        if (edge) {
          const outer = (v: T.Vector3) => v.clone().add(new V((v.x - center(s)) * 0.28, 3.6, 0.45))
          b.quad(prev, p, outer(p), outer(prev), 0x65defb, 0x3c74b2, 0.62 + 0.52 * rand())
        }
        if (j >= 3 && j <= 10 && (edge || rand() > 0.64)) {
          const point = p.clone().lerp(prev, 0.55)
          crystal(
            b,
            point.addScaledVector(up, 0.65),
            -1.4 - rand() * Math.min(2.3, y - grade(s) - 8),
            0.34 + 0.5 * rand(),
            0.06,
          )
        }
      }
    }
    last = roof
    cast(shoulder(s), span * 1.7, 5, 0.38)
  }
}

const ink = 0x1b194b,
  brass = 0xf4a23a,
  gold = 0xffdc80,
  mint = 0x8cfaff,
  slate = 0x4754aa
function observatory(b: Batch, p: T.Vector3, scale: number, side: number, cast: Cast) {
  const at = (y: number) => p.clone().addScaledVector(up, y * scale)
  const band = (y: number, h: number, r: number, r2: number, color: number, top = color) =>
    b.tube(at(y), at(y + h), r * scale, r2 * scale, color, top, 20)
  band(-8, 13, 3.9, 3.45, ink, slate)
  band(1.75, 0.38, 3.84, 3.84, ink, 0xb5beff)
  band(2.13, 0.13, 3.82, 3.82, brass, gold)
  band(4.4, 0.28, 3.85, 3.85, brass, gold)
  band(4.68, 2.44, 3.6, 3.6, ink, ink)
  for (let j = 0; j < 20; j++) {
    const theta = (j * tau) / 20
    const point = (angle: number, y: number, r: number) =>
      at(y).add(new V(cos(angle) * r * scale, 0, sin(angle) * r * scale))
    b.quad(
      point(theta - 0.097, 5, 3.65),
      point(theta + 0.097, 5, 3.65),
      point(theta + 0.097, 6.75, 3.65),
      point(theta - 0.097, 6.75, 3.65),
      0xff9e52,
      0xfffabc,
      j % 3 ? 0.97 : 0.6,
    )
    b.tube(point(theta, 4.7, 3.73), point(theta, 7, 3.73), 0.04 * scale, 0.04 * scale, ink, ink, 4)
  }
  band(7, 0.42, 4.25, 4.25, brass, gold)
  band(7.42, 0.27, 4.31, 4.15, 0x99abef, 0xeed6ff)
  for (let j = 0; j < 6; j++) {
    const a = (j * PI) / 12,
      d = a + PI / 12
    const r = 3.95
    band(7.67 + r * sin(a), r * (sin(d) - sin(a)), r * cos(a), r * cos(d), 0x2a448f, 0x7496d8)
  }
  // Brass ribs of the shutter and an inclined refractor with a luminous lens.
  for (let i = 0; i < 8; i++) {
    const phi = (i * PI) / 4
    const rib = (a: number) =>
      at(7.67 + 3.96 * sin(a)).add(new V(cos(phi), 0, sin(phi)).multiplyScalar(3.96 * cos(a) * scale))
    for (let j = 0; j < 6; j++)
      b.tube(rib((j * PI) / 12), rib(((j + 1) * PI) / 12), 0.08 * scale, 0.08 * scale, gold, brass, 4)
  }
  const telescope = (t: number) => at(8.4 + t * 0.48).add(new V(-side * t * 0.64 * scale, 0, t * 0.59 * scale))
  for (const [a, d, w, color] of [
    [0, 6, 1, ink],
    [3.4, 3.8, 1.12, brass],
    [5.7, 6.4, 1.22, gold],
    [6.4, 6.5, 1.1, ink],
  ]) {
    b.tube(telescope(a), telescope(d), w * scale, w * scale, color, color, 14)
  }
  b.tube(telescope(6.5), telescope(6.68), 0.92 * scale, 0, 0x0396e4, mint, 14, true)
  cast(p, 8 * scale, 5 * scale)
}

// Needle towers carry the port's navigation lights above the smaller domes.
function beaconTower(b: Batch, p: T.Vector3, k: number, cast: Cast) {
  const at = (h: number) => p.clone().addScaledVector(up, h * k)
  const tier = (bottom: number, top: number, w: number, d: number, color: number, tint = color) =>
    b.tube(at(bottom), at(top), k * w, k * d, color, tint, 8)
  tier(-6, 6, 2.65, 1.42, ink, 0x7b72cb)
  tier(6, 7, 1.42, 2.3, ink, brass)
  tier(7, 7.27, 2.3, 2.3, gold)
  tier(7.27, 9.2, 1.75, 1.75, 0xff984b, 0xffefa2)
  for (let j = 0; j < 8; j++) {
    const off = new V(cos((j * PI) / 4), 0, sin((j * PI) / 4)).multiplyScalar(1.78 * k)
    b.tube(at(7.2).add(off), at(9.25).add(off), 0.12 * k, 0.12 * k, ink, ink, 4)
  }
  tier(9.2, 9.62, 2.27, 2.24, brass, gold)
  tier(9.62, 13.72, 2.24, 0.28, 0x343380, 0xa6affd)
  tier(13.72, 15.12, 0.29, 0, brass, gold)
  tier(15, 15.55, 0, 0.42, mint)
  tier(15.55, 16.2, 0.42, 0, mint, 0xffffff)
  cast(p, 6 * k, 4 * k)
}

function arch(b: Batch, s: number, night: boolean, { cast, shoulder, center }: Course) {
  const span = halfRoad(s) + 1.7
  const base = grade(s) + 3.2
  const goldLine = night ? gold : mint
  const point = (a: number, rad: number, depth: number) =>
    new V(center(s) + (span + rad) * cos(a), base + (7.1 + rad) * sin(a), -s + depth)
  for (const side of [-1, 1]) {
    const p = shoulder(s, side * span)
    const top = point(side < 0 ? PI : 0, 0, 0)
    b.tube(p.clone().addScaledVector(up, -2), top, 1.12, 0.71, ink, night ? slate : 0x189cee)
    b.tube(top, top.clone().addScaledVector(up, 0.5), 0.92, 0.92, goldLine)
    cast(p, 3.2, 2.1)
    if (!night) crystal(b, p.clone().addScaledVector(up, -1), 6, 1, side * 0.5, true)
  }
  for (let j = 0; j < 32; j++) {
    const a = (PI * j) / 32,
      d = a + PI / 32
    const front = (r: number) => point(a, r, 0.51)
    const next = (r: number) => point(d, r, 0.51)
    b.quad(front(-0.49), next(-0.49), next(0.46), front(0.46), night ? ink : 0x3955ac, night ? slate : 0x25d9ee)
    b.quad(
      front(-0.49),
      next(-0.49),
      point(d, -0.49, -0.53),
      point(a, -0.49, -0.53),
      night ? brass : 0x4656d6,
      ink,
    )
    b.tube(point(a, 0.56, 0.5), point(d, 0.56, 0.5), 0.13, 0.13, goldLine, goldLine, 6, true)
    b.tube(point(a, -0.52, 0.5), point(d, -0.52, 0.5), 0.085, 0.085, mint, mint, 6, true)
    if (j % 2 === 0) {
      const p = point(a, 0, 0.54)
      b.tube(p, p.clone().add(new V(0, 0, 0.24)), 0.18, 0, goldLine, 0xffffff, 5, true)
    }
    if (!night && j > 3 && j < 29) {
      crystal(b, point(a, 0.2, 0), j % 2 ? 1.6 : 3.2, 0.58, cos(a), j % 4 === 0)
    }
  }
  cast(shoulder(s + 1.5), span * 1.45, 1.8, 0.69)
}

// Painted atmospheric scattering on a spherical mesh and separated 3D ring bands.
function planet(b: Batch, p: T.Vector3, r: number, rings: boolean) {
  const point = (latitude: number, longitude: number) => {
    const x = cos(latitude) * cos(longitude),
      y = sin(latitude),
      z = cos(latitude) * sin(longitude)
    const pos = new V(x, y, z)
      .applyAxisAngle(new V(0, 0, 1), 0.32)
      .multiplyScalar(r)
      .add(p)
    const lit = Math.max(0, -0.7 * x + 0.54 * y + 0.28 * z)
    const band = 0.14 * sin(35 * latitude + 0.52 * sin(longitude * 5)) + 0.045 * cos(84 * latitude)
    const hue = rings
      ? new T.Color(0x532982)
          .lerp(new T.Color(0xfe8369), lit)
          .lerp(new T.Color(0xffecad), Math.max(0, lit * 0.83 + band))
      : new T.Color(0x292065).lerp(new T.Color(0x83ffff), lit)
    hue.lerp(new T.Color(0xfeddfa), 0.8 * (1 - Math.abs(z)) ** 4)
    b.vertex(pos, hue)
  }
  const n = rings ? 48 : 24
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const k = b.xyz.length / 3
      point(PI * (i / n - 0.5), (tau * j) / n)
      if (i && j) b.indices.push(k, k - 1, k - 1 - n, k - 1, k - 2 - n, k - 1 - n)
    }
  }
  if (!rings) return
  const ring = (a: number, radius: number) =>
    new V(cos(a), -0.18 * sin(a), sin(a))
      .applyAxisAngle(new V(0, 0, 1), 0.32)
      .multiplyScalar(radius * r)
      .add(p)
  for (const [inner, outer, paint] of [
    [1.15, 1.28, 0xfcadab],
    [1.3, 1.73, 0xffe2aa],
    [1.8, 1.88, 0xffcedf],
  ]) {
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        d = (tau * (j + 1)) / n
      b.quad(
        ring(a, inner),
        ring(d, inner),
        ring(d, outer),
        ring(a, outer),
        paint,
        paint,
        sin(a) < 0 ? 0.57 : 0.95,
      )
    }
  }
}

function beacons(
  b: Batch,
  start: number,
  end: number,
  night: boolean,
  { cast, shoulder }: Course,
  lights: T.Vector3[],
) {
  for (const side of [-1, 1]) {
    const point = (s: number) => shoulder(s, side * (halfRoad(s) + 0.66))
    for (let s = start; s < end; s += 6) {
      const p = point(s)
      const at = (h: number) => p.clone().addScaledVector(up, h)
      cast(p, 1.6, 1.24)
      if (night) {
        b.tube(at(-0.56), at(1.45), 0.32, 0.19, ink, slate, 6)
        b.tube(at(0.94), at(1.06), 0.26, 0.26, gold, brass, 6)
        b.tube(at(1.34), at(1.63), 0.22, 0.33, gold, 0xfffaba, 6, true)
        b.tube(at(1.63), at(2.08), 0.33, 0, 0xfffaba, 0xff9516, 6, true)
        const next = point(s + 6).addScaledVector(up, 0.85)
        const middle = point(s + 3).addScaledVector(up, 0.54)
        b.tube(at(0.85), middle, 0.045, 0.045, brass, gold, 4)
        b.tube(middle, next, 0.045, 0.045, gold, brass, 4)
      } else {
        crystal(b, at(-0.45), 2.1, 0.46, side * 0.12)
      }
      lights.push(at(1.63).add(new V(0, 0, 0.33)))
    }
  }
}

// Soft lantern halos and ice glints use one additive pass regardless of count.
function glints(root: T.Object3D, positions: T.Vector3[], night: boolean) {
  const time = { value: 0 }
  const glow = new T.ShaderMaterial({
    uniforms: { time, color: { value: new T.Color(night ? 0xffb940 : 0x5bffff) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying float light;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(1300./max(1.,-mv.z),1.,91.);
        light = (.64+.29*sin(time*2.7+position.x+position.z))*(1.-smoothstep(17.,79.,-mv.z));
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float light;
      void main(){
        vec2 d = abs(gl_PointCoord - .5)*2.;
        float a = max(0.,1.-length(d));
        float ray = max(0.,1.-min(d.x,d.y)*18.);
        gl_FragColor = vec4(color,light*a*a*(.72+ray));
      }`,
  })
  root.add(new T.Points(new T.BufferGeometry().setFromPoints(positions), glow))
  return time
}

// Each step yields after one batch, so the next world can be made during
// the current run. Tests and instant replays can drain the same generator.
export function landscapeFor(chapter: number) {
  const work = construirCenario(chapter)
  let step = work.next()
  while (!step.done) step = work.next()
  return step.value
}
export function* construirCenario(chapter: number) {
  const night = chapter === 2
  const root: T.Object3D = new T.Group()
  const track = course(chapter)
  const { mask, cast, shoulder, center } = track
  const { sky, clock, mountains } = polarSky(root, night)
  if (night) {
    const orbits = new Batch()
    planet(orbits, new V(144, -58, -1940), 142, true)
    planet(orbits, new V(-596, 24, -2020), 84, false)
    planet(orbits, new V(982, -110, -2060), 105, false)
    sky.add(
      new T.Mesh(
        orbits.geometry(),
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }),
      ),
    )
  }
  const staticMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const lights: T.Vector3[] = []
  const sections: { start: number; end: number; mesh: T.Mesh }[] = []
  const spinners: T.Mesh[] = []
  const arches = night ? [48, 108, 180, 304, 372, 538, finish] : [129, 304, 486, finish - 41]
  const spinner = new Batch()
  if (night) {
    const star = (j: number) => {
      const radius = j % 2 ? 0.53 : 1.35
      return new V(radius * sin((j * PI) / 5), radius * cos((j * PI) / 5), 0)
    }
    for (const sign of [-1, 1]) {
      const tip = new V(0, 0, sign * 0.52)
      for (let j = 0; j < 10; j++) spinner.quad(star(j), star(j + 1), tip, tip, j % 2 ? brass : gold, 0xfff8d1)
      const ring = (j: number) =>
        new V(1.58 * cos((j * tau) / 32), 0.64 * sin((j * tau) / 32), sin((j * tau) / 32)).applyAxisAngle(
          new V(0, 0, 1),
          sign * 0.65,
        )
      for (let j = 0; j < 32; j++) spinner.tube(ring(j), ring(j + 1), 0.072, 0.072, gold, gold, 4, true)
    }
  } else {
    spinner.tube(new V(0, -1.52, 0), new V(), 0, 0.98, 0xeaffff, 0xa66cff, 6)
    spinner.tube(new V(), new V(0, 1.52, 0), 0.98, 0, 0x6737f8, 0xffe0ff, 6)
  }
  const ornament = spinner.geometry()
  for (let start = 0; start < finish + 90; start += 60) {
    const end = start + 60
    const b = new Batch()
    beacons(b, start, end, night, track, lights)
    if (night) {
      const rand = randFor(start)
      for (let i = 0; i < 5; i++) {
        const s = start + i * 12 + rand() * 5
        const side = i % 2 ? -1 : 1
        const offset = side * (halfRoad(s) + 16 + rand() * 28)
        if (i % 3 === 0) observatory(b, shoulder(s, offset), 0.85 + rand() * 0.7, side, cast)
        else beaconTower(b, shoulder(s, offset), 0.48 + rand() * 0.75, cast)
      }
      if (start !== 240) {
        const side = (start / 60) % 2 ? 1 : -1
        const s = start + 35
        const p = shoulder(s, side * (halfRoad(s) + 9))
        if (start % 180 === 60) beaconTower(b, p, 1.34, cast)
        else observatory(b, p, 1.28, side, cast)
      }
    } else {
      canyon(b, start, end, track)
    }
    for (const s of arches) {
      if (s < start || s >= end) continue
      arch(b, s, night, track)
      const obj = new T.Mesh(ornament, staticMat)
      obj.position.set(center(s), grade(s) + 10.36, -s + 1.47)
      root.add(obj)
      spinners.push(obj)
    }
    const mesh = new T.Mesh(b.geometry(), staticMat)
    root.add(mesh)
    sections.push({ start, end, mesh })
    yield
  }
  if (!night)
    for (const [start, end] of caverns) {
      const b = new Batch()
      vault(b, start, end, track)
      const mesh = new T.Mesh(b.geometry(), staticMat)
      root.add(mesh)
      sections.push({ start, end, mesh })
      yield
    }
  const sparkle = glints(root, lights, night)
  return {
    root,
    mask,
    update(r: Run, cam: T.Camera, reduced: boolean) {
      const s = r.s
      const time = reduced ? 0 : r.age
      sky.position.copy(cam.position)
      mountains.position.copy(cam.position).multiplyScalar(0.83)
      clock.value = sparkle.value = time
      const horizon = night ? 280 : 220
      for (const section of sections) {
        section.mesh.visible = section.end > s - 21 && section.start < s + horizon
      }
      for (const obj of spinners) {
        obj.visible = Math.abs(obj.position.z + s) < horizon
        obj.rotation.y = night ? sin(time * 1.75) * 0.73 : time * 1.25
      }
    },
  }
}
