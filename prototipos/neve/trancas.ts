import * as T from 'three'
import { Run, PI, sin, cos, abs } from './run.ts'

// Each plait has two overlapping lobes and a smaller woven strand. Three draw calls for all the hair.
export function plaits(head: T.Group, hair: T.Material, gold: T.Material) {
  const strands = 12,
    steps = 16
  const bead = new T.SphereGeometry(1, 9, 7)
  const braids = new T.InstancedMesh(bead, hair, strands * steps * 2)
  const highlights = new T.InstancedMesh(
    bead,
    new T.MeshStandardMaterial({ color: '#542720' }),
    strands * steps,
  )
  const bands = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 14), gold, strands * 3)
  for (const set of [braids, highlights, bands]) {
    set.frustumCulled = false
    set.instanceMatrix.setUsage(T.DynamicDrawUsage)
    head.add(set)
  }
  const windPlane = new T.Quaternion()
  const p = new T.Vector3(),
    prev = p.clone(),
    axis = p.clone(),
    side = p.clone(),
    vec = p.clone()
  const up = new T.Vector3(0, 1, 0),
    o = new T.Object3D()
  const bandIndex = Array.from({ length: strands }, (_, i) => 3 + ((i * 7) % 12))
  return (r: Run, inverse: T.Quaternion, lean: number, air: number) => {
    // Keep strands behind the cheek plane in head space, including mid-spin.
    windPlane.setFromAxisAngle(up, -1.32 * r.focus)
    for (let i = 0; i < strands; i++) {
      const a = (i - (strands - 1) / 2) * 0.259
      const x = 0.166 * sin(a),
        y = 0.138 - 0.066 * abs(sin(a)) + 0.048 * cos(i * 2),
        z = -0.158 * cos(a)
      const len = 0.58 + 0.124 * cos(i * 1.9)
      prev.set(x, y, z)
      for (let j = 0; j < steps; j++) {
        const u = (j + 1) / steps
        const wind = r.age * 5 - u * 5 + a * 2
        p.set(
          u * (-0.53 - lean * 0.24 + sin(a) * 0.29 + 0.052 * sin(wind)),
          u * (-0.21 + 0.085 * sin(i * 3) + 0.084 * sin(wind * 0.68) + 0.12 * air + 0.154 * sin(i * 1.8)) -
            0.085 * sin(PI * u),
          (len + air * 0.15) * u + 0.039 * u * cos(wind),
        ).applyQuaternion(windPlane).applyQuaternion(inverse)
        p.x = x + p.x * (1 - .17 * air)
        p.y += y
        p.z = Math.min(z + p.z, z - .2 * Math.sin(u * PI * .76) - .14 * u * air)
        axis.subVectors(p, prev)
        const L = axis.length()
        axis.normalize()
        o.quaternion.setFromUnitVectors(up, axis)
        vec.lerpVectors(prev, p, 0.5)
        const rad = (0.035 - 0.011 * u) * (1 + 0.13 * cos(i * 4))
        const n = i * steps + j
        for (let k = 0; k < 3; k++) {
          const angle = j * 1.82 + (k * 2 * PI) / 3
          side.set(cos(angle), 0, sin(angle)).applyQuaternion(o.quaternion)
          o.position.copy(vec).addScaledVector(side, rad * 0.4)
          o.scale.set(rad * 0.69, L * 0.86, rad * 0.7)
          o.updateMatrix()
          if (k === 2) highlights.setMatrixAt(n, o.matrix)
          else braids.setMatrixAt(n * 2 + k, o.matrix)
        }
        if (j === bandIndex[i]) {
          for (let k = 0; k < 3; k++) {
            const radius = rad * (k === 1 ? 1.16 : 1.23)
            o.position.copy(vec).addScaledVector(axis, (k - 1) * 0.027)
            o.scale.set(radius, k === 1 ? 0.047 : 0.009, radius)
            o.updateMatrix()
            bands.setMatrixAt(i * 3 + k, o.matrix)
          }
        }
        prev.copy(p)
      }
    }
    braids.instanceMatrix.needsUpdate =
      highlights.instanceMatrix.needsUpdate =
      bands.instanceMatrix.needsUpdate =
        true
  }
}
