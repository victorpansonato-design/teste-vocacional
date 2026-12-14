import * as T from 'three'
import { type Folha, type shot } from './enquadramento.ts'
import { Run, sin, smooth, clamp, gradients, surface } from './run.ts'
import partida from './texturas/partida.webp'
import voo from './texturas/voo.webp'
import troca from './texturas/troca.webp'
import retorno from './texturas/retorno.webp'
import circuito from './texturas/circuito.webp'
import atelie from './texturas/atelie.webp'
import orbita from './texturas/orbita.webp'
import prisma from './texturas/prisma.webp'
import cosmos from './texturas/cosmos.webp'
import { classica, conjuntos } from './conjuntos.ts'
import { envolver } from './transicao.ts'
import { postura } from './poses.ts'

// Pixel bounds of the usable cels. Never sample neighbouring or rejected drawings.
type Rect = [number, number, number, number]
const frames: Record<Folha, (Rect | null)[]> = {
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
type Shot = ReturnType<typeof shot>
// Front grab, rear grab and downhill. The deep fourth pose turns the board
// across the slope, so never swap to it during steering or at touchdown.
const skins: Rect[][] = [
  [[43,4,602,621],[660,4,1232,623],[62,628,602,1252]],
  [[23,2,620,611],[639,3,1206,611],[47,629,565,1253]],
  [[37,0,605,619],[670,1,1221,624],[59,629,586,1253]],
  [[15,3,602,623],[640,0,1243,628],[42,625,596,1254]],
  [[34,1,617,622],[668,12,1238,626],[54,628,596,1254]],
]

export async function rider(scene: T.Scene, loader: T.TextureLoader) {
  const atlas = classica ? [partida, voo, troca, retorno] : [partida, voo, circuito, atelie, orbita, prisma, cosmos]
  const sheets = await Promise.all(atlas.map(async url => {
    const map = await loader.loadAsync(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }))
  const geo = new T.PlaneGeometry(1, 1, 54, 62)
  const uv = geo.attributes.uv,
    pos = geo.attributes.position
  // Articulated relief. Feet stay on the board. The trunk is parented to the
  // hip, with a wind joint behind the head and a balancing shoulder.
  const joints = new T.Uint16BufferAttribute(new Uint16Array(pos.count * 4), 4)
  const weights = new T.Float32BufferAttribute(new Float32Array(pos.count * 4), 4)
  geo.setAttribute('skinIndex', joints)
  geo.setAttribute('skinWeight', weights)
  const boot = new T.Bone(),
    hip = new T.Bone(),
    wind = new T.Bone(),
    shoulder = new T.Bone()
  boot.add(hip)
  hip.position.set(0, -0.14, 0)
  hip.add(wind, shoulder)
  wind.position.set(0.1, 0.48, 0)
  shoulder.position.set(0.14, 0.33, 0.04)
  const ink = new T.MeshBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
    map: sheets[0],
  })
  const figure = new T.SkinnedMesh(geo, ink)
  figure.add(boot)
  figure.bind(new T.Skeleton([boot, hip, wind, shoulder]))
  figure.renderOrder = 12
  figure.frustumCulled = false
  scene.add(figure)
  const transform = envolver(scene, ink)
  const shadowMat = new T.MeshBasicMaterial({
    map: sheets[0],
    color: '#364dab',
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    side: T.DoubleSide,
    alphaTest: 0.1,
  })
  shadowMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.a *= texture2D(map,vMapUv).a;',
    )
  }
  const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), shadowMat)
  shadow.renderOrder = -2
  scene.add(shadow)
  const base = new T.Vector3()
  let previous = '',
    aspect = 1
  return (r: Run, cam: T.PerspectiveCamera, view: Shot, reduced: boolean) => {
    const { sheet, frame, roll, pressure, h } = view
    const old = r.t < 16.48 && r.heranca >= 0
    const pick = old ? r.heranca : r.pick
    const stage = classica ? 0 : r.chapter - Number(old)
    const model = stage > 0 ? stage + 2 : pick
    const key = sheet + frame + '/' + model
    if (previous !== key) {
      previous = key
      const custom = !classica && (sheet === 'troca' || sheet === 'retorno')
      const pose = sheet === 'retorno' ? 1 : frame >= 3 ? 2 : 0
      const [l, t, bottomX, bottomY] = custom ? skins[model][pose] : frames[sheet][frame]!
      aspect = (bottomX - l) / (bottomY - t)
      const texture = sheets[custom ? 2 + model : {partida:0, voo:1, troca:2, retorno:3}[sheet]],
        { width, height } = texture.image as HTMLImageElement
      texture.repeat.set((bottomX - l) / width, (bottomY - t) / height)
      texture.offset.set(l / width, 1 - bottomY / height)
      ink.map = shadowMat.map = texture
      // Slight relief in camera space. The board, knees, pack and braid tips
      // occupy different depths when the rider banks. Ink stays in local UVs.
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i)
        const depth =
          0.07 * Math.sin(Math.PI * u) + 0.055 * Math.cos(4 * Math.PI * v) + 0.16 * (1 - smooth(v, 0, 0.3))
        const body = smooth(v, 0.23, 0.53)
        const strand = smooth(v, 0.683, 0.8) * (1 - smooth(u, 0.25, 0.63))
        const arm = smooth(u, 0.71, 0.9) * smooth(v, 0.25, 0.42) * (1 - smooth(v, 0.65, 0.75))
        joints.setXYZW(i, 0, 1, 2, 3)
        weights.setXYZW(i, 1 - body, body * (1 - strand - arm), body * strand, body * arm)
        pos.setXYZ(i, (u - 0.5) * aspect, v - 0.5, depth - 0.07)
      }
      pos.needsUpdate = joints.needsUpdate = weights.needsUpdate = true
    }
    const { flex, impact, bank } = postura(r, view, reduced)
    const pulse = sin(r.age * 6.4)
    const tuck = flex * (0.07 * pressure + 0.115 * (r.compression - r.impulse) + 0.135 * impact)
    hip.position.y = -0.14 - tuck + flex * pulse * 0.006
    hip.rotation.set(flex * pulse * 0.054 - 1.45 * tuck, flex * bank * 0.23, -flex * bank * 0.19)
    wind.rotation.set(
      flex * sin(r.age * 9) * 0.18,
      flex * 0.23 * sin(r.age * 7.7),
      flex * (0.056 * sin(r.age * 12.5) + 0.038 * sin(r.age * 8) - r.braidLean * 0.24),
    )
    shoulder.rotation.set(-flex * pulse * 0.13, flex * 0.18 * bank, flex * (pulse * 0.096 - 0.32 * bank))
    const centre = base.set(r.x, r.y, -r.s).applyMatrix4(cam.matrixWorldInverse)
    const span = (-2 * centre.z) / cam.projectionMatrix.elements[5]
    // Camera space position relative to the physical board contact point.
    const spanH = h * span
    centre.x -= spanH * Math.sin(roll) * 0.44 * (1 - view.fly) * (1 - view.final)
    centre.y += spanH * 0.5
    figure.visible = r.t > 0 || document.body.classList.contains('inspect')
    figure.position.copy(centre).applyMatrix4(cam.matrixWorld)
    figure.quaternion.copy(cam.quaternion)
    figure.rotateZ(roll)
    figure.rotateY(-bank * 0.19 + (reduced ? 0 : sin(r.age * 3.8) * 0.037))
    figure.rotateX(reduced ? 0 : 0.042 * sin(r.age * 5.4) - impact * 0.12)
    figure.scale.setScalar(spanH)
    transform(figure, r.t, conjuntos[pick], reduced, stage, pick)
    const s = r.s
    const { ds: pitch, dx } = gradients(s, r.offset, r.chapter)
    shadow.visible = figure.visible && !r.flying && r.t < 29.58
    shadow.position.set(r.x - 0.39, surface(s + 0.11, r.offset - 0.39) + 0.065, -s - 0.11)
    shadow.rotation.set(-Math.PI / 2 + Math.atan(pitch), Math.atan(dx), 0.69 - bank * 0.12, 'XYZ')
    shadow.scale.set(1.25 * aspect, 2.15, 1)
    shadowMat.opacity = 0.54 * clamp(1 - r.impulse * 0.42)
  }
}
