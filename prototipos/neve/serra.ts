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

/** The sky follows translation only. The camera can look freely around the peaks. */
export function polarSky(root: T.Object3D, night: boolean) {
  const sky = new T.Group()
  root.add(sky)
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    depthWrite: false,
    uniforms: { clock },
    defines: night ? { NIGHT: 1 } : {},
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord = position.xy / -position.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform float clock;
      #ifdef NIGHT
      float sparkle(vec2 p){
        vec2 id = floor(p);
        float seed = fract(52.982 * fract(dot(id,vec2(.06711056,.00583715))));
        vec2 delta = fract(p)-.2-.6*fract(seed*vec2(17.,31.));
        float radius = .024 + .04*pow(seed,10.);
        return step(.72,seed)*(1.-smoothstep(.0,radius,length(delta)))*(.7+.3*cos(5.*id.x+clock*1.8));
      }
      #endif
      void main(){
        float x = coord.x, y = coord.y;
        #ifdef NIGHT
          vec3 col = mix(vec3(.87,.47,.78),vec3(.19,.16,.51),smoothstep(-.21,.0,y));
          col = mix(col,vec3(.026,.05,.21),smoothstep(-.06,.15,y));
          float wave = .041*sin(10.*x+clock*.27)+.022*sin(21.*x-clock*.21);
          float curtain = y+.02-wave+.004*sin(x*98.+clock);
          float shaft = .38+.43*pow(.5+.5*sin(x*160.+sin(x*60.)*4.+clock*.5),2.);
          vec3 glow = mix(vec3(.04,.91,.78),vec3(.52,.18,.96),smoothstep(.02,.16,curtain));
          col += glow * shaft * smoothstep(-.016,.008,curtain)*(1.-smoothstep(.0,.21,curtain));
          col += sparkle(coord*29.)+sparkle(coord*56.)*.78;
        #else
          vec3 col = mix(vec3(1.,.82,.8),vec3(.62,.94,1.),smoothstep(-.18,-.046,y));
          col = mix(col,vec3(.1,.37,.8),smoothstep(-.07,.23,y));
          float mist = y-.05*sin(5.*x)-.02*sin(x*14.+clock*.1);
          col += vec3(.25,.13,.08)*exp(-abs(mist-.064)*35.);
        #endif
        gl_FragColor = vec4(col,1.);
      }`,
  })
  const backdrop = new T.Mesh(new T.PlaneGeometry(19000, 8600).translate(0, 0, -3900), material)
  // Draw after opaque geometry so only unobstructed sky needs the aurora shader.
  backdrop.renderOrder = 9
  sky.add(backdrop)

  // Two folded snow lines at different depths. The near ridge moves more on the descent.
  const positions: number[] = [],
    colors: number[] = []
  const vertex = (x: number, y: number, z: number, color: number) => {
    positions.push(x, y, z)
    new T.Color(color).toArray(colors, colors.length)
  }
  for (const depth of [1400, 790]) {
    const near = depth === 790
    const [sun, shade, base] = night
      ? near
        ? [0x8c9fea, 0x4f50a0, 0x353575]
        : [0xf5bbeb, 0x9672bb, 0x765ca6]
      : near
        ? [0xdef8ff, 0x70b1de, 0x5382c7]
        : [0xfff5f8, 0xa8cfef, 0x94bfef]
    for (let i = -15; i <= 15; i++) {
      const x = (i * 0.16 + 0.03 * sin(i * 23 + depth)) * depth
      const top = (-0.112 + 0.041 * sin(i * 14 + depth) - (near ? 0.07 : 0)) * depth
      for (const sign of [-1, 1]) {
        const drift = 0.027 * cos(i * 9 + depth)
        const peak = () => vertex(x, top, -depth, sign < 0 ? sun : shade)
        const foot = () => vertex(x + sign * depth * 0.19, top - depth * 0.18, -depth, base)
        const edge = () =>
          vertex(x + sign * depth * (0.055 + drift), top - depth * (0.05 + drift), -depth * 0.95, shade)
        const spine = () =>
          vertex(x - depth * (0.02 + drift), top - depth * 0.054, -depth * 0.89, sign < 0 ? sun : shade)
        const bottom = () => vertex(x, -depth * 0.48, -depth * 0.76, base)
        peak()
        edge()
        spine()
        const shoulder = () =>
          vertex(x + sign * depth * 0.106, top - depth * (0.087 - drift), -depth * 0.97, shade)
        peak()
        shoulder()
        edge()
        shoulder()
        foot()
        edge()
        edge()
        spine()
        bottom()
        foot()
        edge()
        bottom()
      }
    }
  }
  const range = new T.BufferGeometry()
  range.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  range.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mountains = new T.Mesh(
    range,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }),
  )
  root.add(mountains)
  return { sky, clock, mountains }
}
