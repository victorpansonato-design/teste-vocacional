import * as T from 'three'
import { smooth, sin, cos, PI, clamp } from './run.ts'
import face from './texturas/rosto.webp'

// Cross sections from the chin to the hairline, in local head coordinates.
// Map the painted portrait to the front half, resolving nose, lips, cheeks and sockets in depth.
export async function portrait(parent: T.Group) {
  const map = await new T.TextureLoader().loadAsync(face)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const row = [
    [0, 0.147, 0.091],
    [0.075, 0.163, 0.074],
    [0.107, 0.168, 0.049],
    [0.138, 0.168, 0.02],
    [0.157, 0.17, 0.003],
    [0.172, 0.171, -0.01],
    [0.18, 0.172, -0.015],
    [0.184, 0.171, -0.019],
    [0.187, 0.17, -0.02],
    [0.19, 0.17, -0.02],
    [0.18, 0.157, -0.02],
  ]
  const coords: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    shut: number[] = []
  const cols = 64,
    rows = 56
  const bell = (x: number) => Math.exp(-x * x)
  for (let j = 0; j <= rows; j++) {
    const y = j / rows
    const b = Math.min(9, Math.floor(10 * y))
    const section = row[b].map((v, k) => T.MathUtils.lerp(v, row[b + 1][k], 10 * y - b))
    for (let i = 0; i <= cols; i++) {
      const a = ((2 * i) / cols - 1) * PI
      const [rx, front, center] = section
      const x = (b === 0 ? 0.075 * Math.sqrt(y * 10) : rx) * sin(a),
        X = Math.abs(x)
      const z = center + (front - center) * cos(a)
      const relief =
        0.045 * bell(x / 0.038) * bell((y - 0.45) / 0.067) +
        0.022 * bell(x / 0.024) * bell((y - 0.522) / 0.136) +
        0.015 * bell((X - 0.1) / 0.049) * bell((y - 0.451) / 0.087) -
        0.011 * bell((X - 0.076) / 0.053) * bell((y - 0.605) / 0.067) +
        0.013 * bell(x / 0.077) * bell((y - 0.271) / 0.09) +
        0.006 * bell(x / 0.049) * bell((y - 0.169) / 0.046)
      const depth =
        (b === 0 ? 0.147 + (z - 0.147) * Math.sqrt(10 * y) : z) + smooth(cos(a), 0.1, 0.67) * relief
      const pos = y * 0.392 - 0.191
      coords.push(x, pos, depth)
      const u = 0.5 + x * 2.29
      uv.push(clamp(u, 0.12, 0.88), 0.022 + y * 0.968)
      const lid = smooth(X, 0.023, 0.046) * (1 - smooth(X, 0.134, 0.164)) * smooth(cos(a), 0.15, 0.5)
      const blink = clamp((y - 0.464) / 0.064) * (1 - smooth(y, 0.669, 0.775)) * lid
      shut.push(x, pos + (0.515 - y) * 0.975 * blink, depth + 0.003 * blink)
      if (i && j) {
        const k = j * (cols + 1) + i
        ix.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  geo.morphAttributes.position = [new T.Float32BufferAttribute(shut, 3)]
  const mat = new T.MeshBasicMaterial({ map })
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 cheek;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncheek=normal;')
    sh.fragmentShader =
      'varying vec3 cheek;\n' +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float front=smoothstep(.05,.55,cheek.z);
      outgoingLight=mix(vec3(.38,.094,.042),outgoingLight,front);
      outgoingLight*=.7+.34*smoothstep(-.75,.4,dot(cheek,vec3(-.45,.36,.87)));
      #include <opaque_fragment>`,
      )
  }
  const mesh = new T.Mesh(geo, mat)
  parent.add(mesh)
  return (age: number) => {
    const phase = age % 3.82
    mesh.morphTargetInfluences![0] = bell((phase - 2.2) / 0.058)
  }
}
