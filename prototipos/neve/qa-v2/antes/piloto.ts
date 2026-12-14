import * as T from 'three'
import { type Folha, type shot } from './enquadramento.ts'
import { Run, sin, smooth, clamp, slope, lift } from './run.ts'
import partida from './texturas/partida.webp'
import ciclo from './texturas/ciclo.webp'
import curva from './texturas/curva.webp'
import pista from './texturas/pista.webp'
import voo from './texturas/voo.webp'
import troca from './texturas/troca.webp'
import retorno from './texturas/retorno.webp'

// Pixel bounds of the usable cels. Never sample neighbouring or rejected drawings.
type Rect = [number, number, number, number]
const frames: Record<Folha, (Rect | null)[]> = {
  curva: [
    [35, 2, 478, 502],
    [542, 2, 984, 502],
    [1050, 2, 1493, 502],
    [35, 505, 487, 1022],
    [548, 505, 1000, 1022],
    [1063, 505, 1514, 1022],
  ],
  partida: [[0, 0, 589, 860]],
  ciclo: [null, null, [1046, 18, 1409, 466], [125, 525, 459, 981]],
  pista: [null, [689, 65, 1236, 602], [59, 610, 606, 1254], [684, 749, 1215, 1254]],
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

export async function rider(scene: T.Scene, loader: T.TextureLoader) {
  const atlas = { curva, partida, ciclo, pista, voo, troca, retorno }
  const sheets = {} as Record<Folha, T.Texture>
  await Promise.all(
    (Object.keys(atlas) as Folha[]).map(async (key) => {
      const map = await loader.loadAsync(atlas[key])
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      sheets[key] = map
    }),
  )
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
    map: sheets.partida,
  })
  const figure = new T.SkinnedMesh(geo, ink)
  figure.add(boot)
  figure.bind(new T.Skeleton([boot, hip, wind, shoulder]))
  figure.renderOrder = 12
  figure.frustumCulled = false
  scene.add(figure)
  const shadowMat = new T.MeshBasicMaterial({
    map: sheets.partida,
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
    const { sheet, frame, roll, anchor, h } = view
    if (previous !== sheet + frame) {
      previous = sheet + frame
      const [l, t, bottomX, bottomY] = frames[sheet][frame]!
      aspect = (bottomX - l) / (bottomY - t)
      const texture = sheets[sheet],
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
    const bank = reduced ? 0 : view.lean
    const flex = reduced ? 0 : (1 - view.fly) * (1 - view.final)
    const pulse = sin(r.age * 6.4)
    hip.rotation.set(flex * (pulse * 0.076 - 0.12 * r.impulse), flex * bank * 0.12, -flex * bank * 0.1)
    wind.rotation.set(
      flex * sin(r.age * 9) * 0.18,
      flex * 0.23 * sin(r.age * 7.7),
      flex * (0.056 * sin(r.age * 12.5) + 0.038 * sin(r.age * 8) - bank * 0.12),
    )
    shoulder.rotation.set(-flex * pulse * 0.13, flex * 0.18 * bank, flex * (pulse * 0.096 - 0.21 * bank))
    const centre = base.set(r.x, r.y, -r.s).applyMatrix4(cam.matrixWorldInverse)
    const span = (-2 * centre.z) / cam.projectionMatrix.elements[5]
    // Camera space position relative to the physical board contact point.
    const spanH = h * span
    centre.x += spanH * ((0.5 - anchor) * aspect - Math.sin(roll) * 0.44 * (1 - view.fly) * (1 - view.final))
    centre.y += spanH * 0.5
    figure.visible = r.t > 0 || document.body.classList.contains('inspect')
    figure.position.copy(centre).applyMatrix4(cam.matrixWorld)
    figure.quaternion.copy(cam.quaternion)
    figure.rotateZ(roll)
    figure.rotateY(-bank * 0.19 + (reduced ? 0 : sin(r.age * 3.8) * 0.037))
    figure.rotateX(reduced ? 0 : 0.042 * sin(r.age * 5.4) - r.impulse * 0.16)
    figure.scale.setScalar(spanH)
    const flash = 1 - smooth(Math.abs(r.t - 16.48), 0, 0.14)
    ink.color.setScalar(reduced ? 1 : 1 + flash * 6)
    const s = r.s
    const onRamp = s < lift && s > lift - 14
    const pitch = slope(s) + (onRamp ? (s - lift + 14) * 0.0296 : 0)
    shadow.visible = figure.visible && !r.flying && r.t < 29.58
    shadow.position.set(r.x - 0.39, r.y + 0.052 + pitch * 0.11, -s - 0.11)
    shadow.rotation.set(-Math.PI / 2 + Math.atan(pitch), 0, 0.69 - bank * 0.12, 'XYZ')
    shadow.scale.set(1.25 * aspect, 2.15, 1)
    shadowMat.opacity = 0.54 * clamp(1 - r.impulse * 0.42)
  }
}
