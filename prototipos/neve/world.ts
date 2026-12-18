import { agruparLuzes } from './festa.ts'
import { atmosphere } from './luz.ts'
import { forestShadows, pisteGeometry, snowMaterial } from './neve.ts'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  curve,
  grade,
  halfRoad,
  road,
  Run,
  lift,
  finish,
  choices,
  sin,
  cos,
  abs,
  PI,
  clamp,
  smooth,
  iceAt,
  loose,
  gradients,
  surface,
  rampLength,
} from './run.ts'
import { spot, flag, texture, seedRandom, takeoff, crown } from './paint.ts'
import { montarObstaculos } from './obstaculos.ts'
import { festaNaPista } from './festa-pista.ts'
import { Trecho } from './travessia.ts'
import { coroas } from './coroas.ts'
import { rastro, marco, vento } from './ambiente.ts'
import landscape from './texturas/vale.webp'
import pins from './texturas/pins.webp'
import tunnel from './texturas/arco.webp'
import tree from './texturas/pinheiro.webp'
import { mountainRange } from './serra.ts'
import { portais } from './portais.ts'
import { landscapeFor, construirCenario } from './cenarios.ts'
import { rider } from './piloto.ts'
import { criarReliquias, montarParceiros } from './reliquias.ts'
import { vitrine } from './vitrine.ts'
import { classica } from './conjuntos.ts'
import { Follow, shot } from './enquadramento.ts'

// The offline CSS reuses these URLs instead of embedding the textures again.
if (import.meta.env.PROD) {
  const style = document.documentElement.style
  style.setProperty('--altitude-vale', `url("${landscape}")`)
  style.setProperty('--altitude-pins', `url("${pins}")`)
}

const V = T.Vector3
const unit = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const ball = new T.SphereGeometry(1, 10, 8)
type World = T.Object3D
function mesh(g: World, geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m)
  o.position.set(x, y, z)
  g.add(o)
  return o
}
function billboard(
  g: World,
  map: T.Texture,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color = '#ffffff',
) {
  const mat = new T.SpriteMaterial({
    map,
    color,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const o = new T.Sprite(mat)
  o.position.set(x, y, z)
  o.scale.set(w, h, 1)
  g.add(o)
  return o
}
function decorate(
  scene: T.Scene,
  fir: T.Texture,
  glow: T.Texture,
  ice: T.Texture,
  cast: (x: number, s: number, h: number) => void,
) {
  const rand = seedRandom(75)
  const dummy = new T.Object3D()
  const plain = new T.MeshLambertMaterial(),
    flat = new T.MeshBasicMaterial()
  // Store the final instance data directly, grouped by distance. No temporary
  // Matrix4, Color or second sorting pass per tree, fence rail or roof tile.
  type Slice = { matrices: number[]; colors: number[] }
  const batches = new Map<T.Material, Map<T.BufferGeometry, Map<number, Slice>>>()
  const palette = new Map<string, T.Color>()
  function piece(
    geo: T.BufferGeometry,
    m: T.Material,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (m === foliage) cast(x, -z, h)
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    if (!batches.has(m)) batches.set(m, new Map())
    const batch = batches.get(m)!
    if (!batch.has(geo)) batch.set(geo, new Map())
    const slices = batch.get(geo)!
    const end = Math.ceil(-z / 104) * 104
    if (!slices.has(end)) slices.set(end, { matrices: [], colors: [] })
    const { matrices, colors } = slices.get(end)!
    dummy.matrix.toArray(matrices, matrices.length)
    if (!palette.has(color)) palette.set(color, new T.Color(color))
    palette.get(color)!.toArray(colors, colors.length)
  }
  const box = (
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    m: T.Material = plain,
  ) => piece(unit, m, color, x, y, z, w, h, d, rx, ry, rz)
  const mid = new V(), v = new V(), railStart = new V(), railEnd = new V()
  function beam(a: T.Vector3, b: T.Vector3, width: number, height: number, color: string, mat = plain) {
    mid.copy(a).lerp(b, 0.5)
    v.subVectors(b, a)
    const length = v.length()
    box(
      color,
      mid.x,
      mid.y,
      mid.z,
      width,
      height,
      length + 0.04,
      -Math.asin(v.y / length),
      Math.atan2(v.x, v.z),
      0,
      mat,
    )
  }
  const foliage = new T.MeshBasicMaterial({
    map: fir,
    alphaTest: 0.55,
    side: T.DoubleSide,
    alphaToCoverage: true,
  })
  const flags = [true, false].map(
    (dark) => new T.MeshBasicMaterial({ map: flag(dark), alphaTest: 0.5, side: T.DoubleSide }),
  )
  const stone = new T.DodecahedronGeometry(1, 0)
  const whiteSnow = '#ffeff5',
    timber = '#8d4831',
    metal = '#303763'
  // Banks, rock outcrops, forest, fence and slalom pennants.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 380; i++) {
      const s = rand() * (finish + 115) - 20,
        off = side * (halfRoad(s) + 1.8 + rand() ** 1.5 * 45)
      const y = road(s, off) - 0.32,
        x = curve(s) + off
      const h = 2.5 + rand() * (s > 53 && s < 161 ? 15 : 6.9)
      if (abs(off) - h * 0.33 < halfRoad(s) + 0.4) continue
      if (abs(off) < 19 && s > 324 && s < 480) continue
      piece(
        plane,
        foliage,
        rand() < 0.5 ? '#c7d6ff' : '#ffffff',
        x,
        y + h * 0.5,
        -s,
        h * (0.46 + rand() * 0.19),
        h,
        1,
        0,
        (rand() - 0.5) * 0.6,
      )
      if (i % 4 === 0 && abs(off) > 15) {
        const w = rand() * 2 + 1.1
        piece(stone, plain, '#727397', x, y, -s, w, w * 0.92, w, 0.1, 0.3)
        piece(stone, plain, whiteSnow, x, y + w * 0.6, -s, w * 0.966, w * 0.54, w * 0.98, 0.1, 0.3)
      }
    }
    for (let i = 0; i * 4.35 < finish + 9; i++) {
      const s = i * 4.35,
        off = side * halfRoad(s),
        x = curve(s) + off,
        y = road(s, off)
      const next = s + 4.35,
        off2 = halfRoad(next) * side,
        x2 = curve(next) + off2,
        y2 = road(next, off2)
      box(timber, x, y + 0.43, -s, 0.22, 1.36, 0.22)
      box(whiteSnow, x, y + 1.125, -s, 0.24, 0.085, 0.245)
      for (const a of [0.34, 0.78]) {
        beam(railStart.set(x, y + a, -s), railEnd.set(x2, y2 + a, -next), 0.14, 0.145, '#c4723e')
        if (a > 0.7)
          beam(railStart.set(x, y + a + 0.091, -s), railEnd.set(x2, y2 + a + 0.091, -next), 0.17, 0.06, whiteSnow)
      }
      if (i % 6 === (side > 0 ? 4 : 1)) {
        box(metal, x, y + 2.5, -s, 0.091, 5.1, 0.09)
        piece(ball, flat, '#ffb500', x, y + 5.05, -s, 0.115, 0.115, 0.115)
        box(metal, x - side * 0.42, y + 4.79, -s, 1.57, 0.075, 0.075)
        piece(
          plane,
          flags[(Math.floor(i / 5) + (side > 0 ? 1 : 0)) % 2],
          '#ffffff',
          x - side * 0.43,
          y + 3.48,
          -s,
          1.34,
          2.57,
          1,
          0.05,
          -side * 0.39,
          0.023,
        )
      }
    }
  }
  // Keep rock ledges anchored below the raised shoulders. Expose distant
  // slopes on the outside of each bend instead of filling both sight lines.
  const cliffNoise = seedRandom(261)
  for (const [start, end, side] of [
    [4, 36, -1],
    [51, 97, 1],
    [118, 144, -1],
    [151, 187, 1],
    [199, 224, -1],
    [282, 310, -1],
  ]) {
    for (let s = start; s < end; s += 3 + cliffNoise() * 3) {
      const w = 2.4 + cliffNoise() * 2.55
      const x = side * (halfRoad(s) + w + 1.35 + cliffNoise() * 3.6)
      const h = w * (0.68 + cliffNoise() * 0.79)
      const y = road(s, x) - h * 0.36
      const tilt = side * (0.16 + cliffNoise() * 0.24)
      const yaw = cliffNoise() * 0.62
      piece(stone, plain, '#66587c', curve(s) + x, y, -s, w, h, w * 1.22, tilt, yaw)
      piece(stone, plain, '#c4c9fc', curve(s) + x, y + h * 0.69, -s, w * 0.94, h * 0.44, w * 1.17, tilt, yaw)
      piece(stone, plain, '#fff1ef', curve(s) + x, y + h * 0.79, -s, w * 0.9, h * 0.39, w * 1.14, tilt, yaw)
    }
  }
  // The tunnel follows the same centreline and grade as the snow.
  const entrance = 102
  const vault = new T.MeshBasicMaterial({
    map: ice,
    side: T.DoubleSide,
    alphaTest: 0.49,
    alphaToCoverage: true,
  })
  for (let n = 0; n < 4; n++) {
    const s = entrance + n * 2.4
    piece(
      plane,
      vault,
      n === 0 ? '#ffffff' : n === 3 ? '#87deff' : '#4073ca',
      curve(s),
      grade(s) + 5.63,
      -s,
      29,
      14,
      1,
    )
    for (const side of [-1, 1]) {
      billboard(
        scene,
        glow,
        curve(s) + side * 7,
        grade(s) + 2.6,
        -s + 0.8,
        4,
        7,
        '#00aaff',
      ).material.opacity = 0.34
    }
  }
  for (let j = 0; j < 35; j++) {
    const s = 76 + rand() * 55
    const side = j % 2 ? 1 : -1
    const off = side * (halfRoad(s) + 5.3 + rand() * 7)
    const h = 10 + rand() * 14
    piece(
      plane,
      foliage,
      j % 3 ? '#b7d2fc' : '#eff6ff',
      curve(s) + off,
      road(s, off) + h / 2 - 0.42,
      -s,
      h * 0.57,
      h,
      1,
    )
  }
  // Alpine village. Roof panels, gables, wooden balconies, chimneys and individual lit windows.
  function chalet(x: number, y: number, s: number, k: number) {
    const color = rand() < 0.5 ? '#723752' : '#9a4726'
    const b = (
      c: string,
      dx: number,
      dy: number,
      dz: number,
      w: number,
      h: number,
      d: number,
      rz = 0,
      m: T.Material = plain,
    ) => box(c, x + dx * k, y + dy * k, -s + dz * k, w * k, h * k, d * k, 0, 0, rz, m)
    b(color, 0, 1, 0, 6, 6, 5)
    b('#ffdb9b', 0, 2.13, 0, 6.06, 1.3, 5.07)
    b(color, 0, 3.95, 0, 3.88, 3.88, 4.9, PI / 4)
    b(metal, 1.8, 5.72, -1, 0.6, 2, 0.6)
    b(whiteSnow, 1.8, 6.8, -1, 0.83, 0.25, 0.81)
    for (const sign of [-1, 1]) {
      b('#403050', sign * 1.71, 5, 0, 4.41, 0.26, 6.4, -sign * 0.615)
      b(whiteSnow, sign * 1.71, 5.28, 0, 4.52, 0.33, 6.46, -sign * 0.615)
    }
    for (const a of [-2, -0.73, 0.73, 2]) {
      b('#422046', a, 3.29, 2.52, 0.89, 0.99, 0.14)
      b('#ffbf48', a, 3.29, 2.61, 0.65, 0.76, 0.05, 0, flat)
      b('#ffffb0', a, 3.29, 2.643, 0.44, 0.58, 0.05, 0, flat)
      b(color, a, 3.29, 2.67, 0.055, 0.81, 0.05)
    }
    b(timber, 0, 2.8, 2.83, 6.44, 0.21, 0.85)
    b(whiteSnow, 0, 3.2, 3.15, 6.44, 0.11, 0.09)
    for (let a = -3; a <= 3; a += 0.56) b(timber, a, 3, 3.13, 0.12, 0.5, 0.12)
    b('#ffe088', 0, 4.83, 2.51, 0.88, 0.88, 0.08, PI / 4, flat)
  }
  for (let i = 0; i < 80; i++) {
    const s = 345 + rand() * 250,
      side = rand() < 0.5 ? -1 : 1,
      off = (16 + rand() * 56) * side
    chalet(curve(s) + off, road(s, off) - 1, s, 0.65 + rand() * 0.71)
  }
  chalet(curve(537) + 21, road(537, 21), 537, 2.65)
  // Approach landmarks reuse the same instanced timber, snow and window batches.
  const clockS = 471, towerOff = -11.4
  const tx = curve(clockS) + towerOff, ty = road(clockS, towerOff)
  box('#613349',tx,ty+4,-clockS,4.2,14,4.2)
  for (const sign of [-1,1]) {
    box('#fac279',tx+sign*1.84,ty+5,-clockS+2.12,.29,11,.22)
    box(whiteSnow,tx+sign*1.37,ty+12,-clockS,4.13,.42,5.8,0,0,-sign*.76)
    box(timber,tx+sign*1.37,ty+11.71,-clockS,4.14,.38,5.73,0,0,-sign*.76)
    for (const dy of [2,4.5]) box('#ffb929',tx+sign*.79,ty+dy,-clockS+2.14,.91,1.44,.12,0,0,0,flat)
  }
  piece(ball,flat,'#fff4b9',tx,ty+8.5,-clockS+2.22,1.53,1.53,.15)
  box(metal,tx,ty+9,-clockS+2.42,.14,1.12,.1)
  box(metal,tx+.32,ty+8.3,-clockS+2.42,.89,.16,.1,0,0,-.5)
  for(const [s,off,paint] of [[342,-12.4,'#d83734'],[382,11.9,'#0f8594'],[426,-12.3,'#de4322']] as const) {
    const x = curve(s)+off, y = road(s,off)
    box(timber,x,y+.7,-s,5.9,5,3.8)
    box(whiteSnow,x,y+3.3,-s,6.38,.45,4.2)
    box('#ffc14b',x,y+1.6,-s+1.92,4.74,1.73,.12,0,0,0,flat)
    for(let i=-4;i<=4;i++) box(i%2 ? paint : '#fff6cc',x+.67*i,y+2.71,-s+2.48,.67,.25,1.69,.33)
    for(const sign of [-1,1]) box(timber,x+sign*2.19,y+1,-s+2.97,.18,3.22,.18)
    box(timber,x,y+.73,-s+2.46,5.33,.18,1.5)
  }
  // Gondola cable with moving cabins.
  const towers = Array.from(
    { length: 8 },
    (_, i) => new V(curve(i * 82 - 23) + 13 + sin(i * 2) * 2, grade(i * 82 - 23) + 13, -i * 82 + 23),
  )
  const lifts: T.Group[] = []
  const cabin = new RoundedBoxGeometry(2.78, 2.27, 2.23, 2, 0.44)
  const windowGeo = new RoundedBoxGeometry(2.83, 1.21, 2.32, 2, 0.3)
  const red = new T.MeshPhongMaterial({ color: '#f82929', shininess: 44 })
  const steel = new T.MeshLambertMaterial({ color: metal })
  const glass = new T.MeshPhongMaterial({ color: '#254880', emissive: '#1b2554' })
  for (const [i, a] of towers.entries()) {
    const column = a.y - road(-a.z, a.x + 2 - curve(-a.z)) + 0.65
    box(metal, a.x + 2, a.y - column * 0.5, a.z, 0.52, column, 0.52)
    box(metal, a.x + 2, a.y, a.z, 6, 0.28, 0.34)
    if (!i) continue
    const b = towers[i - 1]
    beam(a, b, 0.065, 0.065, '#262749')
    beam(a.clone().add(new V(4, 0, 0)), b.clone().add(new V(4, 0, 0)), 0.06, 0.06, '#262749')
    for (let j = 0; j < 3; j++) {
      const g = new T.Group()
      scene.add(g)
      lifts.push(g)
      mesh(g, cabin, red, 0, -2.8)
      mesh(g, windowGeo, glass, 0, -2.62)
      mesh(g, unit, steel, 0, -0.93).scale.set(0.14, 1.9, 0.14)
      for (const x of [-0.62, 0.62]) mesh(g, unit, steel, x, -2.62, 1.17).scale.set(0.085, 1.27, 0.06)
      mesh(g, unit, steel, 0, -1.73).scale.set(2.54, 0.16, 1.88)
      mesh(g, unit, steel, 0, -3.86).scale.set(2.18, 0.19, 1.88)
      for (const dx of [-1.12, 1.12]) mesh(g, unit, steel, dx, -2.55, 1.035).scale.set(0.084, 1.28, 0.17)
      mesh(g, unit, steel, 0, -3.46, 1.117).scale.set(0.04, 0.69, 0.03)
    }
  }
  // Lit arrival gate and a luminous arch before the jump.
  const logo = new T.MeshBasicMaterial({
    map: texture(256, 256, (c) => crown(c, 128, 128, 2.38)),
    alphaTest: 0.5,
  })
  for (const s of [finish - 47]) {
    const x = curve(s),
      y = grade(s)
    const arc = new T.TorusGeometry(7, 0.37, 8, 48, PI)
    mesh(scene, arc, new T.MeshPhongMaterial({ color: '#1447b6' }), x, y, -s)
    mesh(
      scene,
      new T.TorusGeometry(6.8, 0.09, 6, 52, PI),
      new T.MeshBasicMaterial({ color: '#64fcff' }),
      x,
      y,
      -s + 0.322,
    )
    piece(plane, logo, '#ffffff', x, y + 7.37, -s + 0.55, 2.1, 2.1, 1)
    for (let i = 0; i <= 24; i++) {
      piece(
        ball,
        flat,
        '#fff39a',
        x + cos((i * PI) / 24) * 7.08,
        y + sin((i * PI) / 24) * 7.08,
        -s + 0.382,
        0.105,
        0.105,
        0.105,
      )
    }
  }
  // Split repeated shapes by distance. Instancing otherwise submits the
  // whole village and forest on every frame, even after they leave the view.
  const sections: { end: number; obj: T.InstancedMesh }[] = []
  for (const [mat, geos] of batches)
    for (const [geo, slices] of geos) {
      for (const [end, { matrices, colors }] of slices) {
        const obj = new T.InstancedMesh(geo, mat, matrices.length / 16)
        obj.instanceMatrix.array.set(matrices)
        obj.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors), 3)
        scene.add(obj)
        sections.push({ end, obj })
      }
    }
  // Each path has a different silhouette visible all the way through the village.
  const parties = choices.map(() => {
    const g = new T.Group()
    scene.add(g)
    return g
  })
  const wireMat = new T.LineBasicMaterial({ color: '#372450' })
  const paper = new T.MeshBasicMaterial({ color: '#ff8d13' })
  const baseMat = new T.MeshBasicMaterial({ color: '#b93119' })
  for (const s of [316, 344, 382, 415]) {
    const points: T.Vector3[] = []
    for (let j = -6; j <= 6; j++) {
      const x = curve(s) + j * 1.36,
        h = grade(s) + 4.9 + j * j * 0.067
      points.push(new V(x, h, -s))
      if (abs(j) === 6) mesh(parties[0], unit, baseMat, x, h - 3.6, -s).scale.set(0.13, 7.3, 0.13)
      if (j % 2) continue
      mesh(parties[0], ball, paper, x, h - 0.52, -s).scale.set(0.37, 0.48, 0.37)
      for (const k of [-0.91, -0.12])
        mesh(parties[0], unit, baseMat, x, h + k, -s).scale.set(0.39, 0.12, 0.39)
      billboard(parties[0], glow, x, h - 0.47, -s + 0.31, 2.4, 2.4, '#ffb92e')
    }
    parties[0].add(new T.Line(new T.BufferGeometry().setFromPoints(points), wireMat))
  }
  const neon = new T.MeshBasicMaterial({ color: '#ff74f8' })
  for (const s of [330, 374, 420]) {
    const nodes = []
    for (let j = 0; j <= 10; j++) {
      const a = j * PI * 0.2,
        rad = j % 2 ? 1.36 : 2.96
      const v = new V(curve(s) + sin(a) * rad, grade(s) + 8.2 + cos(a) * rad, -s)
      nodes.push(v)
      billboard(parties[1], glow, v.x, v.y, v.z, 1.22, 1.22, '#ff4bff')
    }
    for (let i = 0; i < 10; i++) {
      const p = nodes[i],
        q = nodes[i + 1],
        o = mesh(parties[1], unit, neon)
      o.position.lerpVectors(p, q, 0.5)
      o.lookAt(q)
      o.scale.set(0.088, 0.088, p.distanceTo(q))
    }
  }
  const cyan = new T.MeshBasicMaterial({ color: '#5bffff' })
  for (const s of [316, 350, 390, 423]) {
    const arch = mesh(parties[2], new T.TorusGeometry(6, 0.113, 8, 45, PI), cyan, curve(s), grade(s), -s)
    for (let j = 0; j <= 10; j++) {
      const a = (j * PI) / 10
      billboard(
        parties[2],
        glow,
        arch.position.x + cos(a) * 6,
        arch.position.y + sin(a) * 6,
        -s,
        1.5,
        1.5,
        '#27faff',
      )
    }
  }
  for (const group of parties) {
    for (const node of group.children) if (node instanceof T.Sprite) node.material.opacity = .54
  }
  const lights = new T.Group()
  scene.add(lights)
  const lightMat = new T.MeshBasicMaterial()
  for (const side of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const s = 293 + i * 6.4,
        x = curve(s) + side * (halfRoad(s) - 0.18),
        y = road(s, side * halfRoad(s)) + 1.35 + 0.26 * sin(i)
      mesh(lights, ball, lightMat, x, y, -s).scale.set(0.25, 0.36, 0.25)
      billboard(lights, glow, x, y, -s + 0.3, 2, 2)
    }
  const stars = new T.Group()
  scene.add(stars)
  for (let i = 0; i < 43; i++) {
    const a = (i * 2 * PI) / 43
    const x = curve(362) + sin(a) * 13,
      y = grade(362) + 17 + 4 * cos(3 * a) + 2 * cos(6 * a)
    billboard(stars, glow, x, y, -362, 3, 3)
    mesh(stars, ball, lightMat, x, y, -362).scale.setScalar(0.27)
  }
  parties.forEach(agruparLuzes)
  agruparLuzes(stars)
  const acender = agruparLuzes(lights)
  return (r: Run) => {
    for (const { end, obj } of sections) obj.visible = end > r.s - 40 && end < r.s + 430
    for (const [i, g] of lifts.entries()) {
      const f = (i / 3 + 0.113 + r.age * 0.022) % 7,
        j = Math.floor(f)
      g.position.lerpVectors(towers[j], towers[j + 1], f - j)
      g.rotation.z = sin(i + r.age * 1.6) * 0.027
      g.visible = Math.abs(g.position.z + r.s) < 134
    }
    parties.forEach((p, i) => (p.visible = r.pick === i && r.change > 0.1))
    lights.visible = r.change > 0.1
    stars.visible = lights.visible && r.pick === 1
    if (lights.visible) {
      const color = choices[r.pick].color
      lightMat.color.set(choices[r.pick].light)
      acender(color, r.pick === 2 ? smooth(r.t, 17, 20.9) : 1)
    }
  }
}
function snow(
  scene: T.Scene,
  mask: T.Texture,
  light: boolean,
  tint: T.Vector3,
  piste: ReturnType<typeof pisteGeometry>,
) {
  const { geo, cull } = piste
  const material = snowMaterial(mask, light, tint)
  mesh(scene, geo, material)
  // Curved lip and skirt use the same samples as the physical surface.
  const deck = new T.PlaneGeometry(8.2, rampLength, 24, 40)
  const pos = deck.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const s = lift - rampLength * 0.5 + pos.getY(j),
      x = pos.getX(j)
    pos.setXYZ(j, curve(s) + x, surface(s, x) + 0.012, -s)
  }
  const ramps = [0, 1, 2].map(takeoff)
  const deckMat = new T.MeshBasicMaterial({ map: ramps[0], side: T.DoubleSide })
  mesh(scene, deck, deckMat)
  const skirt = new T.BufferGeometry(),
    xyz: number[] = [],
    tri: number[] = []
  function section(x: number, s: number, connect: boolean) {
    const j = xyz.length / 3
    xyz.push(curve(s) + x, road(s, x) - 0.09, -s, curve(s) + x, surface(s, x) + 0.012, -s)
    if (connect) tri.push(j - 2, j - 1, j, j, j - 1, j + 1)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 40; j++) section(side * 4.1, lift - rampLength * (1 - j / 40), j > 0)
  }
  for (let j = 0; j <= 24; j++) section(8.2 * (j / 24 - 0.5), lift, j > 0)
  skirt.setIndex(tri)
  skirt.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  skirt.computeVertexNormals()
  const wall = new T.MeshLambertMaterial({ color: '#f0811b', side: T.DoubleSide })
  mesh(scene, skirt, wall)
  return (r: Run, shadows: T.Texture) => {
    const { chapter, s } = r
    if (deckMat.map !== ramps[chapter]) {
      deckMat.map = ramps[chapter]
      wall.color.setHex([0xf0811b,0x4042cc,0xbe2182][chapter])
    }
    material.uniforms.firMask.value = shadows
    material.uniforms.rider.value.set(r.offset, s)
    material.uniforms.power.value.set(
      chapter === 0 ? (r.boosting ? 1 : r.charge) : 0,
      chapter === 1 && r instanceof Trecho && r.acesas.has(r.placa) ? 1 : 0,
      r instanceof Trecho ? r.magnetismo : 0,
    )
    cull(s)
  }
}
function powder(scene: T.Scene, glow: T.Texture, light: boolean) {
  const n = light ? 180 : 500,
    rand = seedRandom(4321)
  const data = Array.from({ length: n }, () => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    t: 0,
    max: 1,
    r: 0,
  }))
  const pos = new T.BufferAttribute(new Float32Array(n * 3), 3),
    sizes = new T.BufferAttribute(new Float32Array(n), 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', pos)
  geo.setAttribute('size', sizes)
  const material = new T.ShaderMaterial({
    uniforms: { ratio: { value: 1 }, color: { value: new T.Color() } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float size; uniform float ratio; void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(ratio*size/-mv.z,0.,46.);}`,
    fragmentShader: `uniform vec3 color;void main(){vec2 v=gl_PointCoord-.5;v.x+=.19*v.y;float d=length(v)*2.+.15*cos(atan(v.y,v.x)*5.);gl_FragColor=vec4(color-vec3(.05,.07,0.)*step(.71,gl_PointCoord.y),1.-smoothstep(.75,1.,d));}`,
  })
  const particles = new T.Points(geo, material)
  particles.frustumCulled = false
  scene.add(particles)
  const burst = Array.from({ length: light ? 8 : 32 }, () => billboard(scene, glow, 0, 0, 0, 0.25, 0.25))
  // The board groove lives in ambiente.ts (rastro) and follows the contact point.
  let cursor = 0,
    acc = 0,
    last = -1
  return (r: Run, dt: number, ratio: number, reduced: boolean) => {
    const t = r.t,
      s = r.s
    const grounded = !r.flying && r.jump < 0.1
    particles.visible = r.passagem || t < 29.58
    if (s < last || t === 0) for (const p of data) p.t = 0
    last = s
    const speed = r.speed
    const crust = iceAt(s, r.chapter), powder = loose(s, r.offset)
    acc += dt * (grounded ? 600 + abs(r.edge) * 550 + r.slip * 260 + r.impulse * 1600 + 450*r.braking : 0) *
      speed * (1 - 0.45 * crust + 0.4 * powder) * (reduced ? .12 : light ? .36 : 1)
    while (acc >= 1) {
      acc--
      const p = data[cursor++ % n]
      p.x = r.x - 0.155 + (rand() - 0.5) * 0.32 + r.steer * 0.24
      p.y = surface(s - 0.28, r.offset) + 0.09
      p.z = -s + 0.28
      p.vx = (rand() - 0.66) * (4.2 + 2 * r.turbo) - r.steer * 3.7
      p.vy = -0.72 + rand() * (2.22 + abs(r.steer) * 1.5 + r.impulse * 4)
      p.vz = -r.forward * (0.42 + rand() * 0.29 - 0.15 * r.turbo)
      p.t = p.max = 0.21 + rand() * 0.28
      p.r = 0.014 + rand() ** 3 * (0.144 - 0.055 * crust + .048 * powder)
    }
    for (let i = 0; i < n; i++) {
      const p = data[i]
      p.t -= dt * speed
      if (p.t <= 0 || !t) {
        pos.setXYZ(i, 0, 0, 200)
        continue
      }
      const k = dt * speed
      p.vy -= k * 9.81
      p.x += k * p.vx
      p.y += k * p.vy
      p.z += k * p.vz
      pos.setXYZ(i, p.x, p.y, p.z)
      sizes.setX(i, (p.r * p.t) / p.max)
    }
    material.uniforms.ratio.value = ratio
    material.uniforms.color.value.setRGB(1 - .34 * crust, 1 - .09 * crust, 1)
    sizes.needsUpdate = true
    pos.needsUpdate = true
    burst.forEach((o, i) => {
      o.visible = !reduced && r.sparks > 0
      if (!o.visible) return
      const a = i * 2.4 + r.age * 4,
        h = 1 - r.sparks
      o.position.set(
        r.x + cos(a) * (0.35 + h * 1.2),
        r.y + 0.1 + (1.45 * i) / burst.length + h * 0.8,
        -s + sin(a) * (0.36 + h),
      )
      o.material.color.set(choices[r.pick].light)
      o.scale.setScalar(0.25 * r.sparks)
    })
  }
}

export async function world(canvas: HTMLCanvasElement) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(58, 1, 0.14, 6900)
  const loader = new T.TextureLoader()
  const assets = Promise.all([
    loader.loadAsync(landscape),
    loader.loadAsync(tree),
    rider(scene, loader),
    loader.loadAsync(tunnel),
  ])
  // Generate the track and initialize WebGL while the images load.
  await Promise.resolve() // Let the browser schedule the Image.src requests first.
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const piste = pisteGeometry()
  const [sky, fir, drawLia, ice] = await assets
  ice.colorSpace = sky.colorSpace = fir.colorSpace = T.SRGBColorSpace
  const village = new T.Scene()
  const range = mountainRange(village, sky)
  scene.background = village.background
  const lighting = atmosphere(scene, range)
  const crew = classica ? null : montarParceiros(scene)
  const parceiro = crew && criarReliquias(crew)
  const light = new URLSearchParams(location.search).get('neve') === 'leve'
  const shadows = forestShadows(fir)
  const glow = spot(true),
    updateDecor = decorate(village, fir, glow, ice, shadows.cast)
  const cullSnow = snow(scene, shadows.texture, light, lighting.snow, piste)
  const fx = powder(scene, glow, light)
  const festa = festaNaPista(scene, light)
  const shadow = mesh(
    scene,
    plane,
    new T.MeshBasicMaterial({ map: spot(false), transparent: true, depthWrite: false }),
  )
  // Crown coins, pickup flight and sparkles live in coroas.ts.
  const crowns = coroas(scene, glow)
  const obstacles = montarObstaculos(scene, glow)
  // Board groove, village checkpoint and speed lines.
  const portal = portais(scene)
  const groove = rastro(scene),
    checkpoint = marco(village, glow),
    gusts = vento(scene)
  // Keep only the active scenery in the graph. Replays reuse its geometry and mask.
  scene.add(village)
  const landscapes = new Map<number, ReturnType<typeof landscapeFor>>()
  let active: ReturnType<typeof landscapeFor> = {
    root: village,
    mask: shadows.texture,
    update(r: Run) {
      updateDecor(r)
      checkpoint(r)
    },
  }
  landscapes.set(0, active)
  let chapter = 0
  const preparando = new Set<number>()
  function preparar(proximo: number) {
    if (landscapes.has(proximo) || preparando.has(proximo)) return
    preparando.add(proximo)
    const work = construirCenario(proximo)
    function lote() {
      if (landscapes.has(proximo)) return
      const step = work.next()
      if (step.done) {
        const next = step.value
        landscapes.set(proximo, next)
        renderer.initTexture(next.mask)
        void renderer.compileAsync(next.root, cam, scene)
        requestAnimationFrame(() => piste.prepare(proximo))
      } else requestAnimationFrame(lote)
    }
    requestAnimationFrame(lote)
  }
  // Distant airborne crystals in the sunlight.
  const snowPos = new Float32Array(3000)
  const rnd = seedRandom(915)
  for (let i = 0; i < 1000; i++) snowPos.set([(rnd() - 0.5) * 48, rnd() * 18 - 6, -rnd() * 72], 3 * i)
  const snowGeo = new T.BufferGeometry()
  snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3))
  if (light) snowGeo.setDrawRange(0, 300)
  const flakes = new T.Points(
    snowGeo,
    new T.PointsMaterial({ map: glow, size: 0.098, transparent: true, opacity: 0.83, depthWrite: false }),
  )
  scene.add(flakes)
  let size = 1
  let cap = light ? 1.25 : 2,
    slow = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    cam.aspect = w / h
    renderer.setPixelRatio(
      Math.min(Math.max(1.65, window.devicePixelRatio || 1), cap, Math.sqrt(2300000 / (w * h))),
    )
    renderer.setSize(w, h, false)
    size = canvas.height
  }
  resize()
  // Prepare the rig's shaders before the first steer, while the cover is still up.
  await renderer.compileAsync(scene, cam)
  window.addEventListener('resize', resize)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const shelf = crew && vitrine(renderer, crew, motion)
  const follow = new Follow()
  return (r: Run, dt: number) => {
    if (shelf?.(r.pick)) return
    if (dt > 0 && cap > 1 && !r.waiting && !document.hidden) {
      slow = dt > 1 / 34 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 38) {
        cap = Math.max(1, cap - 0.5)
        slow = 0
        resize()
      }
    }
    const s = r.s,
      reduced = motion.matches
    const turn = Math.atan((r.center(s + 9) - r.center(s)) / 9)
    const view = shot(r, cam.aspect, reduced)
    const camera = follow.sample(r, view, reduced, dt)
    cam.fov = camera.fov
    cam.position.set(camera.x, camera.y, -camera.behind)
    cam.rotation.set(-camera.aim, -camera.yaw, camera.roll, 'YXZ')
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    cam.projectionMatrix.elements[8] = camera.pan
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    if (chapter !== r.chapter) {
      scene.remove(active.root)
      chapter = r.chapter
      piste.course(chapter)
      if (!landscapes.has(chapter)) landscapes.set(chapter, landscapeFor(chapter))
      active = landscapes.get(chapter)!
      scene.add(active.root)
    }
    if (r.passagem && r.s > 45 && r.s < 150) preparar(chapter + 1)
    lighting.update(s, chapter)
    drawLia(r, cam, view, reduced)
    parceiro?.(r, cam, view, reduced)
    obstacles(r, reduced)
    festa(r)
    crowns(r, cam, size, reduced)
    const normal = gradients(s, r.offset, chapter)
    shadow.visible = r.passagem || r.t < 29.58
    shadow.position.set(r.x + 0.08, surface(s, r.offset) + 0.062, -s)
    shadow.rotation.set(-PI / 2 + Math.atan(normal.ds), Math.atan(normal.dx), -turn - 0.25, 'XYZ')
    shadow.scale.set(1.06 + abs(r.steer) * 0.47, 2.85, 1)
    shadow.material.opacity = clamp(0.73 - (r.flying ? r.height : r.jump) * 0.137, 0.18, 0.94)
    cullSnow(r, active.mask)
    active.update(r, cam, reduced)
    fx(r, dt, size, reduced)
    groove(r)
    gusts(r, reduced)
    portal(r, cam.aspect, reduced)
    flakes.visible = !reduced
    flakes.position.set(r.center(s), grade(s) + sin(r.age) * 0.23, -Math.floor(s / 36) * 36 + 3)
    renderer.render(scene, cam)
  }
}
