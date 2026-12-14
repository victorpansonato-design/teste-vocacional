import * as T from 'three'
import { lerp, smooth, sin, cos } from './run.ts'

// Project the painted colour map once, from the summit. The camera moves independently.
// Each crest is traced in the source's pixel space, from left to right.
type Line = [number, number][]
const horizon: Line = [
  [0, 400],
  [85, 430],
  [174, 400],
  [249, 440],
  [315, 420],
  [395, 374],
  [469, 326],
  [565, 389],
  [618, 396],
  [700, 440],
  [756, 438],
  [840, 407],
  [936, 437],
  [1037, 421],
  [1104, 438],
  [1213, 403],
  [1310, 450],
  [1427, 420],
  [1508, 440],
  [1672, 394],
]
const ridge: Line = [
  [0, 490],
  [98, 462],
  [167, 500],
  [307, 435],
  [452, 459],
  [508, 475],
  [574, 521],
  [665, 563],
  [744, 582],
  [835, 542],
  [982, 498],
  [1102, 510],
  [1222, 565],
  [1374, 577],
  [1509, 529],
  [1672, 487],
]
const wood: Line = [
  [0, 565],
  [179, 589],
  [343, 615],
  [478, 576],
  [591, 533],
  [719, 605],
  [917, 645],
  [1104, 662],
  [1245, 634],
  [1453, 570],
  [1672, 536],
]
const foothill: Line = [
  [0, 649],
  [170, 679],
  [315, 673],
  [570, 735],
  [746, 758],
  [850, 740],
  [1108, 714],
  [1242, 699],
  [1492, 682],
  [1672, 617],
]
function elevation(line: Line, x: number) {
  const i = Math.max(
    1,
    line.findIndex(([u]) => u >= x),
  )
  const [a, b] = line[i - 1],
    [c, d] = line[i]
  return lerp(b, d, (x - a) / (c - a))
}

export function mountainRange(scene: T.Scene, map: T.Texture) {
  const cols = 144,
    rows = 86
  const terrain = new T.PlaneGeometry(1, 1, cols, rows)
  const points = terrain.attributes.position
  const uv = terrain.attributes.uv
  for (let i = 0; i < points.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i)
    const x = u * 1672,
      y = v * 941
    const a = elevation(horizon, x),
      b = elevation(ridge, x),
      c = elevation(wood, x),
      d = elevation(foothill, x)
    let depth = 4700
    depth = lerp(depth, 2730 + sin(x * 0.018) * 190, smooth(y, a - 14, a + 12))
    depth = lerp(depth, 1950 + cos(x * 0.016) * 89, smooth(y, b - 16, b + 45))
    depth = lerp(depth, 1350 + sin(x * 0.021) * 70, smooth(y, c - 10, c + 35))
    depth = lerp(depth, 960 + sin(x * 0.015) * 50, smooth(y, d - 10, d + 38))
    depth = lerp(depth, 685, smooth(y, 795, 941))
    const dx = (u - 0.327) * 1.67
    const dy = (0.272 - v) * 0.79 + Math.max(0, 0.12 - v) * 2.2
    points.setXYZ(i, depth * dx, depth * dy, -depth)
  }
  // Continue the hills around both sides of the bend without seams.
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, fog: false })
  for (const side of [-1, 0, 1]) {
    const geom = side === 0 ? terrain : terrain.clone()
    if (side) {
      const attr = geom.attributes.position
      for (let i = 0; i < attr.count; i++) {
        const edge = (side === 1 ? 0.673 : -0.327) * 1.67
        attr.setX(i, -attr.getX(i) - 2 * edge * attr.getZ(i))
      }
    }
    const range = new T.Mesh(geom, material)
    scene.add(range)
  }
  scene.background = new T.Color('#065bec')
  return material
}
