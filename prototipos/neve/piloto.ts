import * as T from 'three'
import { type shot } from './enquadramento.ts'
import { type Run, lerp } from './run.ts'
import { athlete } from './lia.ts'

// A single board origin follows the physics contact through all camera moves.
// Match the projected height without ever flattening or billboard-rotating the mesh.
export async function rider(scene: T.Scene, _loader: T.TextureLoader) {
  const { root, pose } = await athlete()
  const local = new T.Vector3()
  scene.add(root)
  return (r: Run, cam: T.PerspectiveCamera, view: ReturnType<typeof shot>, reduced: boolean) => {
    root.visible = r.t > 0 || document.body.classList.contains('inspect')
    if (!root.visible) return
    pose(r, reduced, cam)
    const depth = -local.copy(root.position).applyMatrix4(cam.matrixWorldInverse).z
    const height = 2 * depth * view.h / cam.projectionMatrix.elements[5]
    root.scale.setScalar(height / lerp(1.78, 1.85, r.focus) * (1 - .18 * view.final))
  }
}
