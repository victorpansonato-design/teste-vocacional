import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Run, gems, curve, surface, smooth, clamp, sin, cos, PI } from './run.ts'
import { texture, spot } from './paint.ts'

// Crown coins. One instanced draw for the gold, one for the ink contour, one for
// contact shadows, one for the halos and one for the pickup sparkles. The coin
// is real geometry: chamfered disc, raised rim and an embossed crown on both faces.

const RADIUS = 0.41 // outer radius of the chamfered disc, metres
const LIFT = 0.65 // centre height above the snow
const PICKUP = 0.42 // seconds of the collection flight

// Stylized gold. A painted matcap keeps the coin legible under any sky or fog
// and the glint travels across bevels and relief as the coin spins.
function goldMatcap() {
  return texture(256, 256, (c) => {
    const base = c.createRadialGradient(118, 112, 8, 128, 128, 128)
    base.addColorStop(0, '#ffffff')
    base.addColorStop(0.55, '#fff5cf')
    base.addColorStop(0.82, '#e7c18b')
    base.addColorStop(1, '#996532')
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    const bounce = c.createRadialGradient(186, 196, 0, 186, 196, 70)
    bounce.addColorStop(0, 'rgba(255,214,160,.55)')
    bounce.addColorStop(1, 'rgba(255,214,160,0)')
    c.fillStyle = bounce
    c.fillRect(0, 0, 256, 256)
    const glint = c.createRadialGradient(84, 74, 0, 84, 74, 46)
    glint.addColorStop(0, 'rgba(255,255,255,.95)')
    glint.addColorStop(0.45, 'rgba(255,255,255,.35)')
    glint.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = glint
    c.fillRect(0, 0, 256, 256)
  })
}

function tint(geo: T.BufferGeometry, color: string) {
  const col = new T.Color(color)
  const n = geo.attributes.position.count
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) data.set([col.r, col.g, col.b], i * 3)
  geo.setAttribute('color', new T.BufferAttribute(data, 3))
  return geo
}

function crownShapes(k: number) {
  // Same silhouette as paint.ts crown(), flipped to y-up and centred.
  const p = (x: number, y: number) => new T.Vector2(x * k, (-y - 3.5) * k)
  const top = new T.Shape()
  const pts: [number, number][] = [
    [-50, -22],
    [-21, -6],
    [0, -40],
    [19, -6],
    [51, -26],
    [36, 20],
  ]
  top.moveTo(p(...pts[0]).x, p(...pts[0]).y)
  for (const q of pts.slice(1)) top.lineTo(p(...q).x, p(...q).y)
  top.quadraticCurveTo(p(0, 10).x, p(0, 10).y, p(-37, 20).x, p(-37, 20).y)
  top.closePath()
  const band = new T.Shape()
  band.moveTo(p(-34, 27).x, p(-34, 27).y)
  band.quadraticCurveTo(p(0, 17).x, p(0, 17).y, p(34, 27).x, p(34, 27).y)
  band.lineTo(p(33, 33).x, p(33, 33).y)
  band.quadraticCurveTo(p(0, 26).x, p(0, 26).y, p(-33, 33).x, p(-33, 33).y)
  band.closePath()
  return [top, band]
}

function coinGeometry() {
  const depth = 0.05,
    bevel = 0.022
  const body = new T.Shape().absarc(0, 0, RADIUS - bevel, 0, 2 * PI, false)
  const disc = new T.ExtrudeGeometry(body, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 18,
  })
  disc.translate(0, 0, -depth / 2)
  const face = depth / 2 + bevel
  const ring = new T.Shape().absarc(0, 0, RADIUS * 0.86, 0, 2 * PI, false)
  ring.holes.push(new T.Path().absarc(0, 0, RADIUS * 0.74, 0, 2 * PI, true))
  const relief = (shapes: T.Shape | T.Shape[], height: number, edge: number) => {
    const front = new T.ExtrudeGeometry(shapes, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: edge,
      bevelSize: edge,
      bevelSegments: 1,
      curveSegments: 12,
    })
    front.translate(0, 0, face - edge * 0.5)
    const back = front.clone().rotateY(PI)
    return [front, back]
  }
  const parts = [
    tint(disc, '#ff9908'),
    ...relief(ring, 0.01, 0.006).map((g) => tint(g, '#ffea61')),
    ...relief(crownShapes(0.0044), 0.016, 0.007).map((g) => tint(g, '#fffce2')),
  ]
  for (const g of parts) g.deleteAttribute('uv')
  const merged = mergeGeometries(parts)!
  const contour = new T.ExtrudeGeometry(body, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 16,
  })
  contour.translate(0, 0, -depth / 2)
  return { merged, contour }
}

const sparkVertex = `attribute float size; attribute float alpha; attribute float tint;
uniform float ratio; varying float vA; varying float vT;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
gl_PointSize=clamp(ratio*size/-mv.z,0.,72.);vA=alpha;vT=tint;}`
const sparkFragment = `varying float vA; varying float vT;
void main(){vec2 v=gl_PointCoord-.5;
float bars=max(1.-abs(v.y)*13.-abs(v.x)*2.2,1.-abs(v.x)*13.-abs(v.y)*2.2);
float core=1.-length(v)*3.4;float a=clamp(max(bars,core),0.,1.)*vA;if(a<.01)discard;
gl_FragColor=vec4(mix(vec3(1.,.72,.13),vec3(1.,.98,.86),vT),a);}`

export function coroas(scene: T.Scene, glow: T.Texture) {
  const count = gems.length
  const { merged, contour } = coinGeometry()
  const gold = new T.InstancedMesh(
    merged,
    new T.MeshMatcapMaterial({ matcap: goldMatcap(), vertexColors: true }),
    count,
  )
  const ink = new T.InstancedMesh(
    contour,
    new T.MeshBasicMaterial({ color: '#a64900', side: T.BackSide }),
    count,
  )
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: spot(false), transparent: true, opacity: 0.34, depthWrite: false }),
    count,
  )
  for (const m of [gold, ink, shade]) {
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
  }
  shade.renderOrder = -1
  // Controlled halo: normal blending so it never burns the snow to white.
  const haloPos = new Float32Array(count * 3)
  const haloGeo = new T.BufferGeometry()
  haloGeo.setAttribute('position', new T.BufferAttribute(haloPos, 3))
  const halo = new T.Points(
    haloGeo,
    new T.PointsMaterial({
      map: glow,
      color: '#ffb31f',
      size: 3.3,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  )
  halo.frustumCulled = false
  scene.add(halo)
  // Pickup sparkles, pooled.
  const sparks = 160
  const sPos = new T.BufferAttribute(new Float32Array(sparks * 3), 3),
    sSize = new T.BufferAttribute(new Float32Array(sparks), 1),
    sAlpha = new T.BufferAttribute(new Float32Array(sparks), 1),
    sTint = new T.BufferAttribute(new Float32Array(sparks), 1)
  const sGeo = new T.BufferGeometry()
  sGeo.setAttribute('position', sPos)
  sGeo.setAttribute('size', sSize)
  sGeo.setAttribute('alpha', sAlpha)
  sGeo.setAttribute('tint', sTint)
  const sMat = new T.ShaderMaterial({
    uniforms: { ratio: { value: 1 } },
    vertexShader: sparkVertex,
    fragmentShader: sparkFragment,
    transparent: true,
    depthWrite: false,
  })
  const sparkle = new T.Points(sGeo, sMat)
  sparkle.frustumCulled = false
  sparkle.renderOrder = 13
  scene.add(sparkle)
  const motes = Array.from({ length: sparks }, () => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    max: 1,
    r: 0,
  }))
  let cursor = 0
  // Expanding rings, pooled. Each owns its material for the fade.
  const ringGeo = new T.RingGeometry(0.84, 1, 40)
  const rings = Array.from({ length: 6 }, () => {
    const m = new T.Mesh(
      ringGeo,
      new T.MeshBasicMaterial({ color: '#fff1a8', transparent: true, depthWrite: false, depthTest: false }),
    )
    m.visible = false
    m.renderOrder = 13
    m.frustumCulled = false
    scene.add(m)
    return { m, age: -1, x: 0, y: 0, z: 0, big: false }
  })
  let ringCursor = 0
  type Flight = { side: number; age: number; x: number; y: number; z: number }
  let flights: Flight[] = []
  const seen: boolean[] = []
  let lastAge = -1
  const dummy = new T.Object3D()
  const rand = Math.random

  function burst(x: number, y: number, z: number, streak: number, forward: number, reduced: boolean) {
    const milestone = streak > 0 && streak % 5 === 0
    const n = (reduced ? 6 : 12) + Math.min(streak, 10) + (milestone ? 14 : 0)
    for (let k = 0; k < n; k++) {
      const slot = cursor++ % sparks
      const p = motes[slot]
      sTint.setX(slot, rand() < 0.35 ? 1 : 0)
      const a = rand() * 2 * PI,
        up = 0.35 + rand() * 0.9
      const v = 1.6 + rand() * (milestone ? 3.4 : 2.3)
      p.x = x
      p.y = y
      p.z = z
      p.vx = cos(a) * v
      p.vy = up * v + 1.2
      p.vz = sin(a) * v * 0.6 - forward * 0.82
      p.life = p.max = 0.38 + rand() * (milestone ? 0.5 : 0.3)
      p.r = 0.11 + rand() ** 2 * (milestone ? 0.26 : 0.17)
    }
    const ring = rings[ringCursor++ % rings.length]
    Object.assign(ring, { age: 0, x, y, z, big: milestone })
  }

  return (r: Run, cam: T.Camera, ratio: number, reduced: boolean) => {
    const s = r.s,
      age = r.age
    const dt = lastAge < 0 || age < lastAge ? 0 : clamp(age - lastAge, 0, 0.1)
    if (age < lastAge || age - lastAge > 0.5 || r.t === 0) {
      flights = []
      for (const p of motes) p.life = 0
      for (const ring of rings) ring.age = -1
    }
    lastAge = age
    // Coins that turned collected since the last frame start their flight.
    r.coins.forEach((c, i) => {
      if (c.got && !seen[i] && r.t > 0 && s - c.s < 3) {
        const x = curve(c.s) + c.x,
          y = surface(c.s, c.x) + LIFT,
          z = -c.s
        flights.push({ side: c.x >= r.offset ? 1 : -1, age: 0, x, y, z })
        burst(x, y, z, r.streak, r.forward, reduced)
      }
      seen[i] = c.got
    })
    seen.length = r.coins.length
    const spinRate = reduced ? 0 : 2.1
    // Compact active instances so off-screen geometry costs no vertex work.
    let i = 0
    for (const [index, c] of r.coins.entries()) {
      if (c.got || c.s - s >= 113 || c.s <= s - 2) continue
      const ground = surface(c.s, c.x)
      const x = curve(c.s) + c.x,
        z = -c.s
      const y = ground + LIFT + (reduced ? 0 : 0.07 * sin(age * 3 + index))
      // Lingers face-on and sweeps quickly through the edge so the crown reads.
      const phase = age * spinRate + index * 0.7
      const yaw = reduced ? 0.25 : phase - 0.42 * sin(2 * phase)
      const near = 0.8 + 0.2 * smooth(c.s - s, -1, 7) + 0.16 * smooth(c.s - s, 9, 38)
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, yaw, 0)
      dummy.scale.setScalar(near)
      dummy.updateMatrix()
      gold.setMatrixAt(i, dummy.matrix)
      dummy.scale.set(near * 1.075, near * 1.075, near * 1.32)
      dummy.updateMatrix()
      ink.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, ground + 0.07, z)
      dummy.rotation.set(0, 0, 0)
      const lift = 1 - 0.25 * (y - ground - LIFT)
      dummy.scale.set(0.78 * near * lift, 1, 0.5 * near * lift)
      dummy.updateMatrix()
      shade.setMatrixAt(i, dummy.matrix)
      haloPos.set([x, y, z - 0.1], i * 3)
      i++
    }
    shade.count = i
    // Collection flight: pops up, spins fast and darts over Lia's shoulder.
    if (flights.length) flights = flights.filter((f) => (f.age += dt) < PICKUP)
    for (const f of flights) {
      const k = f.age / PICKUP,
        e = 1 - (1 - k) ** 3
      const tx = r.x + f.side * 1.38,
        ty = r.y + 2.36,
        tz = -s + 0.4
      dummy.position.set(
        f.x + (tx - f.x) * e,
        f.y + (ty - f.y) * e + 1.03 * sin(PI * k),
        f.z + (tz - f.z) * e,
      )
      dummy.rotation.set(0, f.age * (reduced ? 4 : 26), 0)
      dummy.scale.setScalar((1 + 0.55 * sin(PI * Math.min(1, k * 1.6))) * (1 - k ** 3))
      dummy.updateMatrix()
      gold.setMatrixAt(i, dummy.matrix)
      haloPos.set([dummy.position.x, dummy.position.y, dummy.position.z], i * 3)
      dummy.scale.multiplyScalar(1.075)
      dummy.updateMatrix()
      ink.setMatrixAt(i, dummy.matrix)
      i++
    }
    gold.count = ink.count = i
    haloGeo.setDrawRange(0, i)
    gold.instanceMatrix.needsUpdate = ink.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true
    haloGeo.attributes.position.needsUpdate = true
    // Sparkles keep part of the rider's speed so the burst stays in frame.
    for (let i = 0; i < sparks; i++) {
      const p = motes[i]
      if (p.life <= 0) {
        sAlpha.setX(i, 0)
        sPos.setXYZ(i, 0, -9999, 0)
        continue
      }
      p.life -= dt
      p.vy -= dt * 7.5
      const drag = Math.exp(-dt * 2.2)
      p.vx *= drag
      p.vz = p.vz * drag - r.forward * 0.82 * (1 - drag)
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const f = clamp(p.life / p.max)
      sPos.setXYZ(i, p.x, p.y, p.z)
      sSize.setX(i, p.r * (0.4 + 0.6 * f) * (1 + 0.25 * sin(age * 40 + i)))
      sAlpha.setX(i, f < 0.7 ? f / 0.7 : 1)
    }
    sPos.needsUpdate = sSize.needsUpdate = sAlpha.needsUpdate = sTint.needsUpdate = true
    sMat.uniforms.ratio.value = ratio * 0.5 * cam.projectionMatrix.elements[5]
    for (const ring of rings) {
      if (ring.age < 0) {
        ring.m.visible = false
        continue
      }
      ring.age += dt
      const life = ring.big ? 0.5 : 0.34
      const k = ring.age / life
      if (k >= 1) {
        ring.age = -1
        ring.m.visible = false
        continue
      }
      ring.m.visible = true
      ring.m.position.set(ring.x, ring.y, ring.z - r.forward * 0.6 * ring.age)
      ring.m.quaternion.copy(cam.quaternion)
      ring.m.scale.setScalar((ring.big ? 0.35 + 1.9 * k : 0.3 + 1.1 * k) * (1 - 0.25 * k * k))
      ;(ring.m.material as T.MeshBasicMaterial).opacity = (1 - k) ** 2 * (ring.big ? 0.95 : 0.75)
    }
  }
}
