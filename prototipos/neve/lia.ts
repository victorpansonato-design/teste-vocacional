import { giro } from './enquadramento.ts'
import { arsenal } from './arsenal.ts'
import { portrait } from './rosto.ts'
import { plaits } from './trancas.ts'
import pinSheet from './texturas/pins.webp'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lerp, choices, Run, sin, cos, PI, abs, smooth, gradients, curve, clamp } from './run.ts'
import { texture, crown } from './paint.ts'

const V = T.Vector3
type Part = T.Object3D
type Fabric = T.Material | string
const dark = '#111632',
  blue = '#162356',
  fold = '#383255',
  ivory = '#fff1de',
  skin = '#a64a27',
  hair = '#301728'
const cache = new Map<string, T.Material>()
function material(c: Fabric) {
  if (typeof c !== 'string') return c
  if (!cache.has(c)) cache.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.8 }))
  return cache.get(c)!
}
const sphere = new T.SphereGeometry(1, 12, 9)
function add(p: Part, g: T.BufferGeometry, m: Fabric, x: number, y: number, z: number) {
  const mesh = new T.Mesh(g, material(m))
  mesh.position.set(x, y, z)
  p.add(mesh)
  return mesh
}
function group(p: Part, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  o.position.set(x, y, z)
  p.add(o)
  return o
}
function oval(p: Part, m: Fabric, x: number, y: number, z: number, a: number, b: number, d: number) {
  const o = add(p, sphere, m, x, y, z)
  o.scale.set(a, b, d)
  return o
}
function box(p: Part, m: Fabric, x: number, y: number, z: number, a: number, b: number, d: number, r = 0.02) {
  return add(p, new RoundedBoxGeometry(a, b, d, 1, r), m, x, y, z)
}
const up = new V(0, 1, 0)
function joint(p: Part, m: Fabric, top: number, bottom: number) {
  const radii = [1, 1.04, 1.01, 1.03, 1.09, 1.04, 0.966, 1.031, 1.015, 1]
  const tube = new T.LatheGeometry(
    radii.map((scale, i) => new T.Vector2(lerp(bottom, top, i / 9) * scale, i / 9 - 0.5)),
    18,
  )
  const pos = tube.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    pos.setY(i, y + 0.035 * sin((i % 10) * 1.7 + (Math.floor(i / 10) * PI) / 3) * (1 - 4 * y * y))
  }
  tube.computeVertexNormals()
  const o = add(p, tube, m, 0, 0, 0)
  return (a: T.Vector3, b: T.Vector3) => {
    o.position.lerpVectors(a, b, 0.5)
    const v = b.clone().sub(a)
    o.scale.y = v.length()
    o.quaternion.setFromUnitVectors(up, v.normalize())
  }
}
// Bake nonmoving details into one draw per material within a bone.
function batch(g: T.Group) {
  const layers = new Map<T.Material, T.BufferGeometry[]>()
  for (const o of g.children.slice()) {
    if (!(o instanceof T.Mesh)) continue
    const list = layers.get(o.material) ?? []
    o.updateMatrix()
    list.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix))
    layers.set(o.material, list)
    g.remove(o)
  }
  for (const [m, list] of layers) {
    add(g, mergeGeometries(list), m, 0, 0, 0)
    list.forEach((x) => x.dispose())
  }
}

// Profile the jacket and sleeves with asymmetric folds, gathered hems and stitched cuffs.
function jacketMesh() {
  const rings = [
    [-0.034, 0.213, 0.17],
    [0.006, 0.231, 0.176],
    [0.018, 0.22, 0.17],
    [0.027, 0.247, 0.192],
    [0.061, 0.251, 0.195],
    [0.098, 0.246, 0.187],
    [0.119, 0.227, 0.17],
    [0.13, 0.23, 0.171],
    [0.19, 0.209, 0.158],
    [0.28, 0.218, 0.164],
    [0.343, 0.241, 0.158],
    [0.393, 0.221, 0.135],
    [0.44, 0.142, 0.114],
  ]
  const geo = new T.LatheGeometry(
    rings.map(([y, x]) => new T.Vector2(x, y)),
    36,
  )
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [y, , z] = rings[i % rings.length],
      a = (Math.floor(i / rings.length) * PI) / 18
    p.setXYZ(i, p.getX(i), y + (0.006 + 0.017 * sin((PI * y) / 0.44)) * sin(3 * a + 8 * y), cos(a) * z)
  }
  geo.computeVertexNormals()
  return geo
}
export async function athlete() {
  const root = new T.Group(),
    spin = group(root),
    base = group(spin)
  const jacket = new T.MeshStandardMaterial({ color: '#ffaf02', roughness: 0.68 })
  const trim = new T.MeshStandardMaterial({ color: '#ffbe00', roughness: 0.42 })
  const gold = new T.MeshStandardMaterial({ color: '#ffb51b', metalness: 0.33, roughness: 0.28 })
  const insignia = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => crown(c, 64, 64, 1.12)),
    alphaTest: 0.42,
    side: T.DoubleSide,
  })
  const deck = new T.MeshStandardMaterial({ color: '#142a81' })
  // Curved, rounded tips with two distinct laminate layers.
  const board = group(base)
  for (const [r, m] of [trim, deck].entries()) {
    // Longitudinal tessellation is needed to keep the top sheet flush with the printed tips.
    const geo = new T.BoxGeometry(0.364, 0.018, 1.8, 4, 1, 112)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const z = abs(pos.getZ(i))
      const round = Math.sqrt(1 - clamp((z - 0.735) / 0.165) ** 2)
      pos.setX(i, pos.getX(i) * round * (0.913 + 0.087 * smooth(z, 0.245, 0.707)))
      pos.setY(i, pos.getY(i) + 0.77 * Math.max(0, z - 0.61) ** 2)
    }
    geo.computeVertexNormals()
    add(board, geo, m, 0, 0.019 + 0.018 * r, 0)
  }
  function tipArt(sign: number) {
    const geo = new T.PlaneGeometry(0.26, 0.246, 8, 18)
    geo.rotateX(-PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const z = sign * 0.727 + p.getZ(i)
      p.setXYZ(i, p.getX(i), 0.049 + 0.77 * Math.max(0, abs(z) - 0.61) ** 2, z)
    }
    geo.computeVertexNormals()
    return geo
  }
  for (const sign of [-1, 1]) {
    add(board, tipArt(sign), insignia, 0, 0, 0)
    for (const dz of [0, 0.055])
      box(board, trim, 0, 0.048, sign * (0.482 + dz), 0.34, 0.005, 0.026, 0.001).rotation.y = 0.22
  }
  // The underside reads in the grab at the apex.
  for (const z of [-0.49, 0, 0.49]) {
    const print = add(
      board,
      new T.PlaneGeometry(0.27, 0.31),
      new T.MeshBasicMaterial({
        map: texture(128, 128, (c) => {
          crown(c, 64, 64, 1.14, '#131d62')
        }),
        alphaTest: 0.45,
        side: T.DoubleSide,
      }),
      0,
      0.007,
      z,
    )
    print.rotation.x = PI / 2
  }
  batch(board)
  const skeleton = group(base)
  skeleton.rotation.y = PI * 0.5
  const torso = group(skeleton),
    head = group(torso, 0, 0.653, 0.041)
  const steel = new T.MeshStandardMaterial({ color: '#283765', roughness: 0.6 })
  const cargo = new T.MeshStandardMaterial({ color: '#31283f' })
  const panel = new T.MeshStandardMaterial({ color: '#ffba21' })
  const cuffMat = new T.MeshStandardMaterial({ color: '#fff0ca' })
  const pins = await new T.TextureLoader().loadAsync(pinSheet)
  pins.colorSpace = T.SRGBColorSpace
  pins.repeat.set(0.328, 1)
  pins.anisotropy = 4
  const reward = new T.MeshBasicMaterial({ map: pins, alphaTest: 0.44, side: T.DoubleSide })
  const graphics = [
    'M5 90 Q70 56 32 15 Q64 31 64 53 Q83 37 76 7 Q134 84 91 114 Q104 92 78 72 Q84 100 63 118 Q55 82 5 90Z',
    'M9 108 L47 67 L13 45 L52 43 L73 3 L80 44 L123 49 L91 77 L98 118 L64 90Z',
    'M4 81 Q46 -2 96 26 Q118 37 103 57 Q93 76 72 60 Q96 54 78 46 Q61 40 51 69 Q45 97 120 76 Q60 133 4 81Z',
  ]
  const prints = graphics.map(
    (path) =>
      new T.MeshBasicMaterial({
        map: texture(128, 128, (c) => {
          c.fillStyle = '#fff4ac'
          c.fill(new Path2D(path))
        }),
        alphaTest: 0.45,
        side: T.DoubleSide,
      }),
  )
  const scarf = group(torso, 0, 0.408, -0.198)
  const scarfLinks: T.Group[] = []
  let last = scarf
  for (let j = 0; j < 10; j++) {
    last = group(last, 0, 0, j ? -0.069 : 0)
    box(last, j === 7 ? trim : jacket, 0, 0, -0.037, 0.108, 0.014, 0.081, 0.005)
    box(last, trim, 0.042, 0.009, -0.037, 0.013, 0.005, 0.081, 0.002)
    scarfLinks.push(last)
  }

  oval(torso, cargo, 0, -0.025, 0, 0.221, 0.146, 0.171)
  add(torso, jacketMesh(), jacket, 0, 0, 0)
  oval(torso, skin, 0, 0.454, 0.015, 0.102, 0.138, 0.105)
  oval(torso, blue, 0, 0.422, 0, 0.176, 0.069, 0.153)
  oval(torso, blue, 0, 0.411, -0.049, 0.256, 0.108, 0.211)
  oval(torso, jacket, 0, 0.393, -0.1, 0.27, 0.112, 0.175)
  box(torso, dark, 0, 0.197, 0.171, 0.016, 0.343, 0.019)
  box(torso, steel, 0, 0.213, -0.188, 0.336, 0.396, 0.16, 0.065)
  box(torso, dark, 0, 0.166, -0.255, 0.3, 0.243, 0.078, 0.034)
  box(torso, fold, 0, 0.279, -0.277, 0.282, 0.07, 0.04)
  const badge = add(torso, new T.PlaneGeometry(0.17, 0.158), insignia, 0, 0.158, -0.298)
  badge.rotation.y = PI
  for (const side of [-1, 1]) {
    box(torso, dark, side * 0.146, 0.283, 0.139, 0.055, 0.287, 0.054).rotation.z = -side * 0.14
    box(torso, gold, side * 0.146, 0.248, 0.171, 0.053, 0.035, 0.014)
    box(torso, trim, side * 0.13, 0.066, -0.264, 0.032, 0.071, 0.022)
  }
  for (const side of [-1, 1]) {
    box(torso, steel, side * 0.132, 0.345, 0.135, 0.064, 0.205, 0.058).rotation.z = -side * 0.2
    box(torso, steel, side * 0.076, 0.252, 0.178, 0.15, 0.035, 0.024)
    box(torso, trim, side * 0.158, 0.286, -0.256, 0.018, 0.128, 0.012)
    oval(torso, gold, side * 0.119, 0.278, -0.301, 0.009, 0.009, 0.006)
    box(torso, trim, side * 0.091, 0.115, 0.165, 0.138, 0.018, 0.018).rotation.z = side * 0.53
  }
  box(torso, dark, 0, 0.25, 0.194, 0.078, 0.053, 0.019)
  box(torso, panel, 0, 0.25, 0.207, 0.042, 0.024, 0.012)
  batch(torso)
  const charm = group(torso, 0, 0.25, -0.31)
  add(charm, new T.PlaneGeometry(0.227, 0.227), reward, 0, -0.102, 0).rotation.y = PI
  oval(charm, gold, 0, 0.007, 0, 0.017, 0.016, 0.012)
  const tailPrints = [-1, 1].map((sign) => {
    return add(board, tipArt(sign), reward, 0, 0, 0)
  })
  const baseCrown = board.children.find((mesh) => (mesh as T.Mesh).material === insignia)!
  const packCrown = torso.children.find((mesh) => (mesh as T.Mesh).material === insignia)!
  // Raised lens, exposed brow and separate face mesh with its own expression rig.
  const blink = await portrait(group(head))
  oval(head, hair, 0, 0.081, -0.062, 0.202, 0.202, 0.191)
  oval(head, hair, 0, -0.009, -0.089, 0.179, 0.152, 0.13)
  const band = oval(head, blue, 0, 0.107, -0.016, 0.224, 0.048, 0.241)
  band.rotation.x = -0.21
  const glass = group(head, 0, 0.193, 0.143)
  glass.rotation.x = -0.32
  for (const [k, col] of [dark, ivory, dark].entries()) {
    box(glass, col, 0, 0, k * 0.016, 0.41 - 0.017 * k, 0.155 - 0.014 * k, 0.109, 0.049)
  }
  const lens = new T.MeshBasicMaterial({
    map: texture(512, 192, (c) => {
      const grad = c.createLinearGradient(0, 0, 480, 145)
      ;['#261854', '#7b43df', '#f64f69', '#ff9b16', '#fff7ac'].forEach((s, i) => grad.addColorStop(i / 4, s))
      c.fillStyle = grad
      c.fillRect(0, 0, 512, 192)
      c.fillStyle = '#fffc'
      c.fill(new Path2D('M119 0L164 0L60 192L5 192Z M180 0L192 0L91 192L77 192Z'))
      c.fillStyle = '#50114680'
      c.fill(new Path2D('M0 170L102 145L120 161L203 112L267 140L301 107L410 168L512 100L512 195L0 195Z'))
    }),
  })
  const visor = new T.PlaneGeometry(0.348, 0.112, 42, 14)
  const coords = visor.attributes.position
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i),
      y = coords.getY(i)
    coords.setXYZ(
      i,
      x * (1 - 0.052 * (y / 0.056) ** 4),
      y + 0.026 * Math.exp(-((x / 0.037) ** 2)) * smooth(-y, 0, 0.056),
      0.103 - 0.85 * x * x,
    )
  }
  add(glass, visor, lens, 0, 0, 0)
  for (const side of [-1, 1]) {
    oval(head, skin, side * 0.177, -0.002, 0.015, 0.042, 0.059, 0.034)
    oval(head, '#702513', side * 0.191, 0, 0.035, 0.023, 0.034, 0.012)
    add(head, new T.TorusGeometry(0.056, 0.008, 9, 28), gold, side * 0.201, -0.098, 0.044).rotation.y =
      side * 0.73
    oval(head, gold, side * 0.193, -0.044, 0.044, 0.013, 0.013, 0.014)
    box(head, gold, 0.212 * side, 0.13, 0.083, 0.027, 0.068, 0.072).rotation.x = -0.21
    box(head, dark, 0.223 * side, 0.13, 0.083, 0.011, 0.047, 0.032).rotation.x = -0.21
  }
  batch(glass)
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) / 5
    for (let j = 0; j < 8; j++) {
      const b = j * 0.4 - 0.86,
        k = Math.sqrt(1 - a * a * 0.82)
      oval(
        head,
        i % 2 ? '#421f20' : hair,
        a * 0.181 + 0.007 * sin(j * 4),
        0.094 + k * 0.17 * cos(b),
        -0.037 - k * 0.192 * sin(b),
        0.032,
        0.034,
        0.046,
      ).rotation.x = -b
    }
  }
  head.remove(band)
  batch(head)
  head.add(band)
  const hairPose = plaits(head, material(hair), gold)
  const sleevePrint = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => crown(c, 64, 64, 1.16, '#142963')),
    alphaTest: 0.4,
    side: T.DoubleSide,
  })
  const outfit = arsenal(head, torso, board)
  const forearm = new T.MeshStandardMaterial({color: '#fff0ca'})
  const limbs = [-1, 1].map((side) => {
    const boot = group(skeleton, side * 0.305, 0, 0)
    boot.rotation.y = side * 0.23
    // Rounded sole, welt, leather toe, elastic ankle, laces and buckles.
    for (const [m, y, h, w, d] of [
      [dark, 0.074, 0.049, 0.223, 0.399],
      [ivory, 0.107, 0.026, 0.22, 0.386],
      [panel, 0.144, 0.063, 0.217, 0.38],
    ] as const) {
      box(boot, m, 0, y, 0.024, w, h, d, 0.028)
    }
    oval(boot, panel, 0, 0.163, 0.091, 0.109, 0.081, 0.135)
    box(boot, panel, 0, 0.225, -0.043, 0.206, 0.193, 0.246, 0.065)
    box(boot, blue, 0, 0.25, 0.037, 0.102, 0.17, 0.11, 0.04).rotation.x = -0.37
    for (let j = 0; j < 3; j++) {
      box(boot, ivory, 0, 0.212 + j * 0.028, 0.14 - j * 0.021, 0.102, 0.012, 0.016).rotation.z =
        j % 2 ? 0.18 : -0.18
    }
    box(boot, dark, 0, 0.318, -0.023, 0.221, 0.046, 0.243, 0.023)
    box(boot, trim, 0, 0.29, -0.025, 0.229, 0.052, 0.258, 0.024)
    box(boot, dark, 0, 0.198, -0.075, 0.222, 0.04, 0.201, 0.015)
    box(boot, steel, 0, 0.189, -0.157, 0.161, 0.164, 0.045, 0.022).rotation.x = -0.18
    for (const k of [-1, 1]) {
      box(boot, steel, k * 0.103, 0.175, 0.005, 0.033, 0.109, 0.132, 0.016).rotation.x = 0.38
      box(boot, trim, k * 0.115, 0.184, -0.002, 0.024, 0.074, 0.084, 0.012).rotation.x = 0.38
      oval(boot, dark, k * 0.127, 0.182, -0.002, 0.008, 0.016, 0.016)
      box(boot, dark, k * 0.112, 0.295, 0.036, 0.02, 0.04, 0.055)
      for (let j = 0; j < 6; j++)
        box(boot, dark, k * 0.106, 0.074, j * 0.054 - 0.122, 0.019, 0.034, 0.024, 0.005)
    }
    batch(boot)
    const thigh = joint(skeleton, cargo, 0.133, 0.139),
      calf = joint(skeleton, cargo, 0.133, 0.113)
    const knee = oval(skeleton, cargo, 0, 0, 0, 0.137, 0.141, 0.139)
    const pocket = group(skeleton)
    for (const k of [-1, 1]) oval(pocket, gold, 0.058 * side, 0.045, 0.073 * k, 0.007, 0.008, 0.008)
    box(pocket, steel, 0, 0, 0, 0.081, 0.18, 0.221)
    box(pocket, dark, side * 0.037, 0.037, 0, 0.034, 0.064, 0.213)
    box(pocket, panel, side * 0.054, 0.016, 0.05, 0.012, 0.064, 0.029)
    batch(pocket)
    const crease = oval(skeleton, fold, 0, 0, 0, 0.134, 0.052, 0.134)
    const arm = joint(torso, jacket, 0.096, 0.119),
      sleeve = joint(torso, jacket, 0.077, 0.098)
    const cinch = joint(skeleton, panel, 0.128, 0.132)
    const cuff = joint(torso, blue, 0.061, 0.09),
      stripe = joint(torso, forearm, 0.097, 0.107)
    const shoulder = oval(torso, jacket, 0.212 * side, 0.34, 0, 0.119, 0.119, 0.124)
    const logo = add(torso, new T.PlaneGeometry(0.155, 0.132), sleevePrint, 0, 0, 0)
    const piping = joint(torso, panel, 0.101, 0.103)
    const elbow = oval(torso, jacket, 0, 0, 0, 0.099, 0.096, 0.1)
    const glove = group(torso)
    oval(glove, dark, 0, 0, 0, 0.064, 0.098, 0.075)
    oval(glove, dark, -side * 0.048, 0, 0.04, 0.032, 0.054, 0.034)
    box(glove, trim, 0.047 * side, 0.025, 0, 0.032, 0.04, 0.08)
    for (let k = 0; k < 4; k++)
      oval(glove, blue, 0, -0.072, -0.046 + k * 0.03, 0.04, 0.057 - 0.007 * k, 0.019)
    batch(glove)
    return {
      side,
      thigh,
      calf,
      knee,
      pocket,
      crease,
      arm,
      sleeve,
      cuff,
      cinch,
      stripe,
      shoulder,
      elbow,
      glove,
      logo,
      piping,
    }
  })

  function pose(r: Run, reduced: boolean, cam: T.Camera, studio = false) {
    const { s, age, t, steer, change } = r
    const finish = r.passagem ? 0 : smooth(t, 28.65, 30)
    const focus = Math.max(r.focus, finish)
    const air = sin(PI * r.air),
      action = Math.max(r.jump, air)
    const bounce = (sin(s * 0.47) * 0.009 + sin(s * 0.19) * 0.013) * (1 - focus)
    const preload = smooth(t, 13.15, 13.9) * (1 - smooth(t, 14, 14.6))
    const bend = 0.105 * action + 0.144 * r.impulse + 0.086 * preload + 0.06 * r.compression - 0.075 * finish + 0.055 * r.braking
    const lean = clamp(steer * 0.94 - r.velocity * 0.016, -1, 1) * (1 - focus)
    root.position.set(r.x, r.y + 0.012, -s)
    const normal = gradients(s, r.offset)
    const launch = smooth(t, 13.95, 14.31) * (1 - smooth(t, 18.95, 19.5))
    const heading = -Math.atan2(curve(s + 3) - curve(s - 3), 6)
    root.rotation.order = 'ZXY'
    root.rotation.x = lerp(Math.atan(normal.ds), -0.24 + cos(PI * r.air) * 0.34, launch)
    root.rotation.z = Math.atan(normal.dx) * (1 - launch)
    const spinAngle = giro(r, reduced)
    spin.rotation.order = 'YXZ'
    spin.rotation.y = heading - 0.12 - lean * 0.45 + spinAngle
    spin.rotation.z = -lean * 0.24 + air * 0.18 + r.focus * 0.26
    spin.rotation.x = action * 0.23 + r.focus * 0.13
    const hips = new V(-0.095 * r.focus, 0.72 - bend + bounce - 0.034 * abs(lean), -0.197 + lean * 0.11 + 0.14 * r.focus)
    torso.position.copy(hips)
    torso.rotation.order = 'YXZ'
    torso.rotation.y = 1.07 + lean * 0.24 + air * 0.1 - 0.49 * focus
    torso.rotation.x = 0.45 - 0.16 * finish + preload * 0.33 + bend * 1.15 - 0.28 * focus + 0.04 * sin(age * 3)
    torso.rotation.z = -0.1 + lean * 0.31 + action * 0.31
    head.rotation.y = -0.12 - 0.27 * lean
    head.rotation.x = -0.38 - 1.46 * bend
    head.rotation.z = -0.18
    glass.visible = r.pick < 1 || (!studio && t < 16.45)
    band.visible = glass.visible
    blink(age)
    if (focus > 0) {
      const target = torso
        .getWorldQuaternion(new T.Quaternion())
        .invert()
        .multiply(studio ? new T.Quaternion().setFromEuler(new T.Euler(-0.04, -0.33, 0.03)) : cam.quaternion)
      target.multiply(
        new T.Quaternion().setFromEuler(
          new T.Euler(
            0.012 + 0.047 * sin(age * 2.4),
            -0.24 + 0.055 * sin(age * 1.6) + 0.16 * change,
            0.11 + 0.043 * sin(age * 2),
          ),
        ),
      )
      head.quaternion.slerp(target, focus)
    }
    for (const l of limbs) {
      const { side } = l
      const hip = hips.clone().add(new V(0.105 * side, 0, -0.036 * side))
      const k = new V(
        0.302 * side + 0.028,
        0.466 - bend * 0.62,
        0.16 + bend * 0.71 + 0.054 * lean + 0.025 * side,
      )
      const ankle = new V(0.305 * side, 0.285, -0.012)
      l.thigh(hip, k)
      l.calf(ankle, k)
      l.cinch(ankle.clone().lerp(k, 0.37), ankle.clone().lerp(k, 0.49))
      l.knee.position.copy(k)
      l.pocket.position.lerpVectors(hip, k, 0.6).x += 0.128 * side
      l.pocket.rotation.set(-0.81, side * 0.24, -0.16 * side)
      l.crease.position.lerpVectors(k, ankle, 0.39)
      l.crease.rotation.x = -0.46
      const el = new V(
        side * (0.48 + action * 0.035 - focus * 0.03),
        0.166 + 0.27 * finish + (side < 0 ? -0.12 : 0.24) * action - side * 0.12 * lean + side * 0.04 * focus,
        0.008 + side * 0.04,
      )
      const wrist = new V(
        side * (0.72 - 0.28 * finish + 0.015 * action - focus * 0.05 - 0.085 * abs(lean)),
        -0.045 +
          finish * 0.714 + action * (side < 0 ? -0.16 : 0.48) -
          side * 0.19 * lean +
          side * 0.08 * focus +
          0.035 * sin(age * 4 + side),
        0.14 - side * 0.034 + 0.07 * focus,
      )
      l.logo.position.lerpVectors(l.shoulder.position, el, 0.43)
      l.logo.position.z += 0.123 * (focus * 2 - 1)
      l.logo.rotation.y = (1 - focus) * PI + 0.13 * side
      l.logo.rotation.z = side * 0.38
      l.piping(el.clone().lerp(wrist, 0.68), el.clone().lerp(wrist, 0.76))
      l.elbow.position.copy(el)
      l.arm(l.shoulder.position, el)
      l.sleeve(el, wrist)
      l.cuff(el.clone().lerp(wrist, 0.77), wrist)
      l.stripe(el.clone().lerp(wrist, 0.09), el.clone().lerp(wrist, 0.68))
      l.glove.position.copy(wrist).lerp(el, -0.2)
      l.glove.rotation.z = side * (0.4 + action * 0.73) + 0.26 * focus * sin(6 * age) - focus * 0.6 * side
    }
    const inv = spin.quaternion.clone().multiply(skeleton.quaternion).multiply(torso.quaternion).multiply(head.quaternion).invert()
    hairPose(r, inv, r.braidLean, air)
    outfit(r, reduced, studio)
    const active = r.pick >= 0 && (studio || t >= 16.54)
    const index = active ? r.pick : 0
    const tint = new T.Color(choices[index].color)
    const mix = studio ? Number(active) : smooth(t, 16.54, 16.74)
    const bright = new T.Color(choices[index].light)
    jacket.color.set('#ffb70a').lerp(new T.Color(['#112552','#602592','#083055'][index]), mix)
    trim.color.set('#ffb400').lerp(bright, mix)
    panel.color.set('#ffba21').lerp(tint, mix)
    cuffMat.color.set('#fff0ca').lerp(new T.Color(['#fb4225', '#7a1958', '#fbfcff'][index]), mix)
    forearm.color.copy(cuffMat.color).lerp(new T.Color([skin, skin, '#ffde6e'][index]), mix)
    deck.color.set('#162884').lerp(new T.Color(['#801535', '#511570', '#005568'][index]), mix)
    steel.color.set('#26325c').lerp(deck.color, mix * 0.64)
    cargo.color.set('#352e46').lerp(new T.Color(['#482738', '#41214d', '#173254'][index]), mix)
    deck.emissive.copy(tint).multiplyScalar(r.sparks * 0.38)
    jacket.emissive.copy(tint).multiplyScalar(r.sparks * 0.27)
    pins.offset.x = index / 3 + 0.0025
    charm.visible = active && index === 1
    charm.rotation.z = sin(age * 6) * 0.22 + lean * 0.24
    baseCrown.visible = packCrown.visible = !active
    tailPrints.forEach((m) => {
      m.visible = active
      m.material = prints[index]
    })
    for (const l of limbs) l.logo.material = active ? prints[index] : sleevePrint
    scarf.visible = active && index === 0
    if (scarf.visible) {
      scarf.rotation.set(-0.53, -0.91, 0)
      scarfLinks.forEach((link, j) =>
        link.rotation.set(
          0.17 * sin(age * 8 - j * 0.82),
          0.085 * cos(age * 5 - j * 0.45),
          0.07 * sin(age * 4 + j),
        ),
      )
    }
  }
  const cloth = texture(256, 256, (c) => {
    c.fillStyle = '#fffcf8'
    c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 4) {
      c.fillStyle = 'rgba(56,12,60,.055)'
      c.fillRect(x, 0, 1, 256)
      c.fillRect(0, x, 256, 1)
    }
  })
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping
  cloth.repeat.set(3, 2)
  for (const m of [cargo, jacket, panel, cuffMat, steel]) m.map = cloth
  // Painterly dark silhouette on grazing angles and visible warm bounced light.
  const treated = new Set<T.Material>()
  root.traverse((obj) => {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material instanceof T.MeshStandardMaterial) ||
      treated.has(obj.material)
    )
      return
    treated.add(obj.material)
    obj.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float nv=max(0.,dot(normalize(vViewPosition),normal));
      float edge=smoothstep(.09,.295,nv);
      float sheen=pow(1.-nv,2.)*max(0.,dot(normal,normalize(vec3(-.71,.7,0.))));
      float band=smoothstep(-.13,-.06,dot(normal,normalize(vec3(-.45,.8,.42))));
      outgoingLight*=mix(vec3(.61,.54,.72),vec3(1.065,1.04,1.),band);
      outgoingLight=mix(vec3(.009,.006,.026),outgoingLight,edge);
      outgoingLight+=vec3(1.,.49,.14)*sheen*.51;
      outgoingLight=mix(outgoingLight,vec3(1.,.93,.82),smoothstep(.38,.79,sheen)*(1.-smoothstep(.06,.16,nv)));
      #include <opaque_fragment>
    `,
      )
    }
  })
  return { root, pose }
}
