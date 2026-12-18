import * as T from 'three'
import { type shot } from './enquadramento.ts'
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
import { postura, encolhe, frames, skins } from './poses.ts'

type Shot = ReturnType<typeof shot>

export async function rider(scene: T.Scene, loader: T.TextureLoader) {
  const atlas = classica ? [partida, voo, troca, retorno] : [partida, voo, circuito, atelie, orbita, prisma, cosmos]
  async function carregar(url: string) {
    const map = await loader.loadAsync(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  // A partida pode começar assim que a pose inicial estiver pronta. Antecipamos
  // as demais folhas por etapa, mantendo uma pose válida numa conexão lenta.
  const sheets: T.Texture[] = [await carregar(partida)]
  const pedidos = new Set<number>([0])
  function preparar(i: number) {
    if (!atlas[i] || pedidos.has(i)) return
    pedidos.add(i)
    void carregar(atlas[i]).then(t => { sheets[i] = t }).catch(() => {
      // Evitar disparar uma nova requisição a cada frame em caso de falha.
      setTimeout(() => pedidos.delete(i), 8000)
    })
  }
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
    const { sheet, frame, roll, h, grab } = view
    const old = r.t < 16.48 && r.heranca >= 0
    const pick = old ? r.heranca : r.pick
    const stage = classica ? 0 : r.chapter - Number(old)
    const model = stage > 0 ? stage + 2 : pick
    if (r.t > 0) {
      preparar(1)
      if (!r.chapter && r.t > 3) {
        preparar(2)
        preparar(3)
        if (!classica) preparar(4)
      }
      if (r.chapter) preparar(classica ? 2 : r.chapter + 4)
    }
    const custom = !classica && (sheet === 'troca' || sheet === 'retorno')
    const indice = custom ? 2 + model : {partida:0, voo:1, troca:2, retorno:3}[sheet]
    if (!sheets[indice]) preparar(indice)
    const substituta = r.flying && sheets[1] ? 'voo' : 'partida'
    const key = sheets[indice] ? sheet + frame + '/' + model : substituta + '/base'
    if (previous !== key) {
      previous = key
      const pose = sheet === 'retorno' ? 1 : frame >= 3 ? 2 : 0
      const [l, t, bottomX, bottomY] = !sheets[indice] ? frames[substituta][0]! :
        custom ? skins[model][pose] : frames[sheet][frame]!
      aspect = (bottomX - l) / (bottomY - t)
      const texture = sheets[indice] ?? sheets[substituta==='voo' ? 1 : 0],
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
    const pose = postura(r, view, reduced)
    const { flex, impact, bank } = pose
    const pulse = sin(r.age * 6.4)
    // The load before the lip is part of the same tuck: knees close, then spring.
    // Weight leads the carve, braid tips lag behind the change of edge.
    // The boot bone stays at the origin even at maximum knee compression.
    const transfer = flex * (r.edge - r.braidLean)
    const load = flex * Math.min(.9, r.braking + .4 * r.slip)
    const tuck = Math.min(.16, encolhe(r, view, pose) + .041 * load + .072 * grab)
    hip.position.x = .035 * transfer - .044 * grab
    hip.position.y = -0.14 - tuck + flex * pulse * 0.006
    hip.rotation.set(flex * pulse * 0.054 - 1.45 * tuck, flex * bank * 0.23 + .29 * grab, -flex * bank * 0.19 + .15 * grab)
    wind.rotation.set(
      flex * sin(r.age * 9) * 0.18,
      flex * 0.23 * sin(r.age * 7.7),
      flex * (0.056 * sin(r.age * 12.5) + 0.038 * sin(r.age * 8) - r.braidLean * 0.24 + impact * .17) - .18 * transfer - .19 * grab,
    )
    shoulder.rotation.set(-flex * pulse * 0.13, flex * 0.18 * bank, flex * (pulse * 0.096 - 0.32 * bank) - .41 * grab)
    const centre = base.set(r.x, r.y, -r.s).applyMatrix4(cam.matrixWorldInverse)
    const span = (-2 * centre.z) / cam.projectionMatrix.elements[5]
    // Camera space position relative to the physical board contact point.
    const spanH = h * span
    // Keeps the board on its contact point while carving; a trick turns about the centre.
    centre.x -= spanH * Math.sin(roll - view.trickRoll) * 0.44 * (1 - view.fly) * (1 - view.final)
    centre.y += spanH * 0.5
    figure.visible = r.t > 0 || document.body.classList.contains('inspect')
    figure.position.copy(centre).applyMatrix4(cam.matrixWorld)
    figure.quaternion.copy(cam.quaternion)
    figure.rotateZ(roll)
    figure.rotateY(-bank * 0.19 - .57 * grab + (reduced ? 0 : sin(r.age * 3.8) * 0.037))
    figure.rotateX(reduced ? 0 : 0.042 * sin(r.age * 5.4) - impact * 0.12 + .27 * grab)
    figure.scale.setScalar(spanH)
    transform(figure, r.t, conjuntos[pick], reduced, stage, pick)
    const s = r.s
    const { ds: pitch, dx } = gradients(s, r.offset, r.chapter)
    // A course that hands over to the next keeps riding, with its shadow, to the portal.
    shadow.visible = figure.visible && !r.flying && (r.passagem || r.t < 29.58)
    shadow.position.set(r.x - 0.39, surface(s + 0.11, r.offset - 0.39) + 0.065, -s - 0.11)
    shadow.rotation.set(-Math.PI / 2 + Math.atan(pitch), Math.atan(dx), 0.69 - bank * 0.12, 'XYZ')
    shadow.scale.set(1.25 * aspect, 2.15, 1)
    shadowMat.opacity = 0.54 * clamp(1 - r.impulse * 0.42 - r.jump * .67)
  }
}
