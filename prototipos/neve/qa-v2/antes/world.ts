import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  curve,
  grade,
  halfRoad,
  road,
  ramp,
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
  lerp,
  slope,
  gems,
} from './run.ts'
import { spot, flag, texture, coin, seedRandom, takeoff, crown } from './paint.ts'
import landscape from './texturas/vale.webp'
import tunnel from './texturas/arco.webp'
import tree from './texturas/pinheiro.webp'
import { mountainRange } from './serra.ts'
import { rider } from './piloto.ts'
import { shot } from './enquadramento.ts'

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
function decorate(scene: T.Scene, fir: T.Texture, glow: T.Texture, ice: T.Texture) {
  const rand = seedRandom(75)
  const dummy = new T.Object3D()
  const plain = new T.MeshLambertMaterial(),
    flat = new T.MeshBasicMaterial()
  const batches = new Map<T.Material, Map<T.BufferGeometry, { mat: T.Matrix4; c: T.Color }[]>>()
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
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    if (!batches.has(m)) batches.set(m, new Map())
    const batch = batches.get(m)!
    if (!batch.has(geo)) batch.set(geo, [])
    batch.get(geo)!.push({ mat: dummy.matrix.clone(), c: new T.Color(color) })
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
  function beam(a: T.Vector3, b: T.Vector3, width: number, height: number, color: string, mat = plain) {
    const mid = a.clone().lerp(b, 0.5),
      v = b.clone().sub(a)
    box(
      color,
      mid.x,
      mid.y,
      mid.z,
      width,
      height,
      v.length() + 0.04,
      -Math.asin(v.y / v.length()),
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
      const s = rand() * 680 - 20,
        off = side * (halfRoad(s) + 1.8 + rand() ** 1.5 * 45)
      const y = road(s, off) - 0.32,
        x = curve(s) + off
      const h = 2.5 + rand() * (s > 53 && s < 161 ? 15 : 6.9)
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
    for (let i = 0; i < 117; i++) {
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
        beam(new V(x, y + a, -s), new V(x2, y2 + a, -next), 0.14, 0.145, '#c4723e')
        if (a > 0.7)
          beam(new V(x, y + a + 0.091, -s), new V(x2, y2 + a + 0.091, -next), 0.17, 0.06, whiteSnow)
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
    const off = side * (halfRoad(s) + 1.4 + rand() * 6)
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
  chalet(curve(537) + 14, grade(537), 537, 2.65)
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
    box(metal, a.x + 2, a.y - 6, a.z, 0.52, 12, 0.52)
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
  for (const s of [finish]) {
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
    for (const [geo, items] of geos) {
      const slices = new Map<number, typeof items>()
      for (const item of items) {
        const end = Math.ceil(-item.mat.elements[14] / 104) * 104
        if (!slices.has(end)) slices.set(end, [])
        slices.get(end)!.push(item)
      }
      for (const [end, list] of slices) {
        const obj = new T.InstancedMesh(geo, mat, list.length)
        list.forEach(({ mat, c }, i) => {
          obj.setMatrixAt(i, mat)
          obj.setColorAt(i, c)
        })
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
        rad = j % 2 ? 1.77 : 3.74
      const v = new V(curve(s) + sin(a) * rad, grade(s) + 8.2 + cos(a) * rad, -s)
      nodes.push(v)
      billboard(parties[1], glow, v.x, v.y, v.z, 1.81, 1.81, '#ff4bff')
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
    for (let j = 0; j < 17; j++) {
      const a = (j * PI) / 16
      billboard(
        parties[2],
        glow,
        arch.position.x + cos(a) * 6,
        arch.position.y + sin(a) * 6,
        -s,
        2.4,
        2.4,
        '#27faff',
      )
    }
  }
  const lights = new T.Group()
  scene.add(lights)
  const lightMat = new T.MeshBasicMaterial()
  for (const side of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const s = 293 + i * 6.4,
        x = curve(s) + side * (halfRoad(s) - 0.18),
        y = road(s, halfRoad(s)) + 1.35 + 0.26 * sin(i)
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
  return (r: Run) => {
    for (const { end, obj } of sections) obj.visible = end > r.s - 40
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
      for (const [i, o] of lights.children.entries()) {
        if (o instanceof T.Sprite) o.material.color.set(color)
        o.visible = r.pick !== 2 || r.t > 17 + (i % 52) * 0.08
      }
    }
  }
}
function snow(scene: T.Scene) {
  const geo = new T.BufferGeometry(),
    p: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const n = 80
  for (let i = 0; i <= 690; i++) {
    const s = i - 25,
      h = halfRoad(s)
    for (let j = 0; j <= n; j++) {
      const q = j - n / 2,
        x = q * 0.43 + Math.sign(q) * Math.max(0, abs(q) - 19) ** 2 * 0.17
      p.push(x + curve(s), road(s, x), -s)
      uv.push(x / h, s)
      const a = i * (n + 1) + j
      if (j < n && i < 690) idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
    }
  }
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec2 q;varying float dist;
  void main(){q=uv;vec4 mv=modelViewMatrix*vec4(position,1.);dist=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 q;varying float dist;
  float rand(vec2 p){return fract(sin(dot(mod(p,1024.),vec2(17.37,54.8)))*4375.33);}
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
  void main(){
   vec2 a=vec2(q.x*7.,q.y);
   a.x+=sin(a.y*.37)*.29+noise(a*vec2(1.4,.62))*.12;
   float streak=noise(a*vec2(11.,.43))*.23+noise(a*vec2(3.8,.62))*.44+noise(a*vec2(.77,.48))*.33;
   streak=mix(streak,floor(streak*7.)/7.,.63);
   float shadow=noise(vec2(a.x*.086,(a.y+a.x*.69)*.38))*.67+noise(a*vec2(.45,.87))*.26+noise(a*1.56)*.07;
   float shade=smoothstep(.52,.61,shadow)*(.14+.63*smoothstep(.15,.95,abs(q.x)))+.2*smoothstep(.78,1.1,abs(q.x));
   float track=smoothstep(.81,.95,noise(vec2(a.x*18.+.54*sin(a.y*.37),floor(q.y*.12))));
   vec3 day=mix(vec3(.62,.686,.97),vec3(1.,.931,.936),streak*1.43);
   vec3 col=mix(day,vec3(.324,.477,.804),shade);
   float near=1.-smoothstep(6.,38.,dist);
   col+=near*(noise(a*86.)*.022-.011+(streak-.5)*.23+track*.034);
   col+=near*pow(rand(floor(a*73.)),88.)*.069;
   col=mix(col,vec3(.713,.792,.985),smoothstep(15.,160.,dist)*.62);
   float tunnel=smoothstep(90.,102.,a.y+noise(a*2.)*.72)*(1.-smoothstep(109.,114.,a.y));
   col=mix(col,vec3(.23,.41,.8)+vec3(0.,.39,.35)*pow(min(1.,abs(q.x)),3.),.79*tunnel);
   gl_FragColor=vec4(col,1.);
  }`,
  })
  mesh(scene, geo, mat)
  const jump = new T.PlaneGeometry(8.2, 14, 1, 32)
  const pos = jump.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const s = lift - 7 + pos.getY(j)
    pos.setXYZ(j, curve(s) + pos.getX(j), grade(s) + ramp(s) + 0.008, -s)
  }
  mesh(scene, jump, new T.MeshBasicMaterial({ map: takeoff(), side: T.DoubleSide }))
  for (const side of [-1, 1])
    for (let i = 0; i < 28; i++) {
      const s = lift - 13.75 + i * 0.5,
        h = ramp(s)
      mesh(
        scene,
        unit,
        new T.MeshLambertMaterial({ color: '#ff8a08' }),
        curve(s) + side * 4,
        grade(s) + h / 2 - 0.06,
        -s,
      ).scale.set(0.32, h + 0.16, 0.55)
    }
  return (s: number) => {
    const row = Math.max(0, Math.floor(s) - 5)
    geo.setDrawRange(row * n * 6, (690 - row) * n * 6)
  }
}
function powder(scene: T.Scene, glow: T.Texture) {
  const n = 500,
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
  const burst = Array.from({ length: 32 }, () => billboard(scene, glow, 0, 0, 0, 0.25, 0.25))
  let cursor = 0,
    acc = 0,
    last = -1
  const path = new T.BufferGeometry(),
    pathPos = new T.BufferAttribute(new Float32Array(3 * 2 * 100), 3)
  path.setAttribute('position', pathPos)
  const idx: number[] = []
  for (let i = 0; i < 198; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  path.setIndex(idx)
  const trail = mesh(
    scene,
    path,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.29, side: T.DoubleSide, depthWrite: false }),
  )
  trail.frustumCulled = false
  return (r: Run, dt: number, ratio: number) => {
    const t = r.t,
      s = r.s
    const grounded = !r.flying && r.jump < 0.1
    if (s < last || t === 0) for (const p of data) p.t = 0
    if (t === 0 || !grounded || s < last || r.done || s - last > 3) {
      last = -1
      path.setDrawRange(0, 0)
    }
    if (!r.done && grounded && s - last > 0.155) {
      if (last < 0) {
        for (let j = 0; j < 200; j++) pathPos.setXYZ(j, r.x, r.y + 0.02, -s)
      }
      pathPos.array.copyWithin(6, 0, -6)
      for (let j = 0; j < 2; j++)
        pathPos.setXYZ(j, r.x + (j - 0.5) * (0.145 + r.boost * 0.26), r.y + 0.054, -s + 0.094)
      pathPos.needsUpdate = true
      last = s
      path.setDrawRange(0, idx.length)
    }
    ;(trail.material as T.MeshBasicMaterial).color.set(
      choices[r.pick]?.color ?? (r.boost > 0 ? '#5efbff' : '#b0b8ed'),
    )
    const speed = r.speed
    acc += dt * (grounded ? 920 + abs(r.steer) * 490 + r.impulse * 1600 : 15) * speed
    while (acc >= 1) {
      acc--
      const p = data[cursor++ % n]
      p.x = r.x - 0.155 + (rand() - 0.5) * 0.32 + r.steer * 0.24
      p.y = r.y + 0.085
      p.z = -s + 0.41
      p.vx = (rand() - 0.77) * 4.2 - r.steer * 3.1
      p.vy = -0.72 + rand() * (2.22 + abs(r.steer) * 1.5 + r.impulse * 4)
      p.vz = -8 - rand() * 6
      p.t = p.max = 0.21 + rand() * 0.28
      p.r = 0.014 + rand() ** 3 * 0.144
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
    material.uniforms.color.value.set('#ffffff')
    sizes.needsUpdate = true
    pos.needsUpdate = true
    burst.forEach((o, i) => {
      o.visible = r.sparks > 0
      if (!o.visible) return
      const a = i * 2.4 + r.age * 4,
        h = 1 - r.sparks
      o.position.set(
        r.x + cos(a) * (0.35 + h * 1.2),
        r.y + 0.1 + (1.45 * i) / 32 + h * 0.8,
        -s + sin(a) * (0.36 + h),
      )
      o.material.color.set(choices[r.pick].light)
      o.scale.setScalar(0.38 * r.sparks)
    })
  }
}

export async function world(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(58, 1, 0.14, 6900)
  const loader = new T.TextureLoader()
  const [sky, fir, drawLia, ice] = await Promise.all([
    loader.loadAsync(landscape),
    loader.loadAsync(tree),
    rider(scene, loader),
    loader.loadAsync(tunnel),
  ])
  ice.colorSpace = sky.colorSpace = fir.colorSpace = T.SRGBColorSpace
  mountainRange(scene, sky)
  scene.fog = new T.FogExp2('#aecbff', 0.0061)
  const sun = new T.DirectionalLight('#ffe5cd', 2.35)
  sun.position.set(-6, 8, 2)
  const rim = new T.DirectionalLight('#ffe7d0', 2.6)
  rim.position.set(2, 4, -6)
  scene.add(new T.HemisphereLight('#fffbff', '#a0a1fc', 1.75), sun, rim)
  const glow = spot(true),
    updateDecor = decorate(scene, fir, glow, ice)
  const cullSnow = snow(scene)
  const fx = powder(scene, glow)
  const shadow = mesh(
    scene,
    plane,
    new T.MeshBasicMaterial({ map: spot(false), transparent: true, depthWrite: false }),
  )
  const disc = new T.CylinderGeometry(0.32, 0.32, 0.09, 44)
  const coinFace = new T.MeshBasicMaterial({ map: coin(), transparent: true, alphaTest: 0.32 })
  const golden = new T.MeshBasicMaterial({ color: '#ff9400' })
  const coins = gems.map((c) => {
    const g = new T.Group()
    scene.add(g)
    const d = mesh(g, disc, golden)
    d.rotation.x = PI * 0.5
    mesh(g, new T.PlaneGeometry(0.665, 0.665), coinFace, 0, 0, 0.057)
    billboard(g, glow, 0, 0, -0.03, 1.54, 1.54, '#ffab00')
    g.position.set(curve(c.s) + c.x, grade(c.s) + 0.77, -c.s)
    return g
  })
  // Distant airborne crystals in the sunlight.
  const snowPos = new Float32Array(3000)
  const rnd = seedRandom(915)
  for (let i = 0; i < 1000; i++) snowPos.set([(rnd() - 0.5) * 48, rnd() * 18 - 6, -rnd() * 72], 3 * i)
  const snowGeo = new T.BufferGeometry()
  snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3))
  const flakes = new T.Points(
    snowGeo,
    new T.PointsMaterial({ map: glow, size: 0.098, transparent: true, opacity: 0.83, depthWrite: false }),
  )
  scene.add(flakes)
  let size = 1
  let cap = 2,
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
  window.addEventListener('resize', resize)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  return (r: Run, dt: number) => {
    if (dt > 0 && cap > 1 && !r.waiting && !document.hidden) {
      slow = dt > 1 / 34 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 38) {
        cap = Math.max(1, cap - 0.5)
        slow = 0
        resize()
      }
    }
    const s = r.s,
      t = r.t,
      f = r.focus,
      reduced = motion.matches
    const turn = Math.atan((curve(s + 9) - curve(s)) / 9)
    const view = shot(r, cam.aspect, reduced)
    const { begin, edge, fly, trick, change, after, final } = view
    const yaw = turn * 0.68 + view.pan * 0.65 + (reduced ? 0 : 0.115 * trick - 0.16 * change - 0.045 * fly)
    const release = reduced ? 0 : smooth(t, 13.87, 14.38) * (1 - smooth(t, 14.44, 14.96))
    const d = release * 8.6 + 6.58 - 2.37 * begin - 1.52 * edge - 1.88 * fly - 0.96 * change - 1.12 * after
    const behind = s - cos(yaw) * d,
      margin = halfRoad(behind) - 1.35
    const x = clamp(r.x - sin(yaw) * d, curve(behind) - margin, curve(behind) + margin)
    const aim =
      0.375 -
      0.068 * release +
      0.036 * sin(s * 0.039) -
      0.029 * begin -
      0.186 * edge -
      0.04 * fly +
      0.026 * after -
      0.067 * trick +
      0.082 * final
    const shake = reduced ? 0 : r.impulse * sin(t * 60) * 0.033
    const roll = reduced ? 0 : r.steer * 0.042 + 0.014 * sin(s * 0.032) + 0.052 * fly - 0.084 * change
    cam.fov = 58 + 3 * sin(t * 0.57) - 3 * begin - 6 * edge + 2 * fly - 6 * trick - 6 * change + 2 * after
    const tail = view.y + view.h * 0.5
    const angle = aim + Math.atan((tail * 2 - 1) * Math.tan((cam.fov * PI) / 360))
    const rise = d * Math.tan(angle)
    cam.position.set(x, r.y + rise + shake, -behind)
    cam.rotation.set(-aim, -Math.atan2(r.x - x, s - behind), roll, 'YXZ')
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    cam.projectionMatrix.elements[8] = -2 * view.pan + 0.087 * fly * (1 - trick)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    drawLia(r, cam, view, reduced)
    coins.forEach((g, i) => {
      const c = r.coins[i]
      g.visible = !c.got && c.s - s < 113 && c.s > s - 2
      if (!g.visible) return
      g.scale.setScalar(0.35 + 0.65 * smooth(c.s - s, -0.5, 10))
      g.rotation.y = 0.42 * sin(r.age * 3 + i * 0.33)
      g.position.y = grade(c.s) + 0.54 + 0.06 * sin(r.age * 3 + i)
    })
    shadow.position.set(r.x + 0.18, road(s, r.offset) + 0.052 + (s <= lift ? ramp(s) : 0), -s + 0.052)
    shadow.rotation.set(
      -PI / 2 + slope(s) + (s < lift && s > lift - 14 ? (s - lift + 14) * 0.029 : 0),
      0,
      -turn - 0.25,
      'XYZ',
    )
    shadow.scale.set(1.06 + abs(r.steer) * 0.47, 2.85, 1)
    shadow.material.opacity = clamp(0.73 - r.height * 0.137, 0.18, 0.94)
    cullSnow(s)
    updateDecor(r)
    fx(r, dt, size)
    flakes.position.set(curve(s), grade(s) + sin(r.age) * 0.23, -Math.floor(s / 36) * 36 + 3)
    renderer.render(scene, cam)
  }
}
