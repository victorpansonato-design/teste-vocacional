import * as T from 'three'
import { abs, curve, halfRoad, road, ice, iceAt, finish } from './run.ts'

export const atlasDepth = 768
const rows = finish + 200

// The light mask stores only silhouettes cast by the actual trees in world XZ.
// One atlas for the run, no realtime shadow pass or imported piste artwork.
export function forestShadows(fir: T.Texture) {
  const atlas = document.createElement('canvas')
  atlas.width = 512
  atlas.height = 4096
  const ctx = atlas.getContext('2d')!
  const texture = new T.CanvasTexture(atlas)
  texture.flipY = false
  function cast(x: number, s: number, h: number) {
    if (abs(x - curve(s)) > halfRoad(s) + h * 2.05) return
    const k = atlas.height / atlasDepth
    ctx.setTransform(0, k, -16, -5 * k / 8, (x + 32) * 8, (s + 16) * k)
    ctx.drawImage(fir.image as HTMLImageElement, -h * 0.29, -h, h * 0.58, h)
  }
  return { cast, texture }
}

// Track coordinates stay in metres. The edge blend, slip patch and lighting
// are independent vertex attributes, never a texture stretched to road width.
export function pisteGeometry() {
  const geo = new T.BufferGeometry()
  const p: number[] = [],
    uv: number[] = [],
    zone: number[] = [],
    idx: number[] = []
  const n = 80
  for (let i = 0; i <= rows; i++) {
    const s = i - 25,
      h = halfRoad(s),
      center = curve(s)
    for (let j = 0; j <= n; j++) {
      const q = j - n / 2
      const x = q * 0.46 + Math.sign(q) * Math.max(0, abs(q) - 21) ** 2 * 0.18
      p.push(x + center, road(s, x), -s)
      uv.push(x, s)
      zone.push(abs(x) / h, ice(s))
      const a = i * (n + 1) + j
      if (j < n && i < rows) idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
    }
  }
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('zone', new T.Float32BufferAttribute(zone, 2))
  geo.computeVertexNormals()
  // Precompute the next trail off the critical frame. Share indices/UVs and
  // copy only the changing attributes into the existing WebGL buffers.
  const cache = new Map<number, Float32Array[]>()
  const names = ['position', 'normal', 'zone']
  const snapshot = (g: T.BufferGeometry) => names.map(n => new Float32Array(g.getAttribute(n).array))
  cache.set(0, snapshot(geo))
  function prepare(chapter: number) {
    if (cache.has(chapter)) return
    const next = new T.BufferGeometry()
    const pos = geo.getAttribute('position').clone()
    const regions = geo.getAttribute('zone').clone()
    for (let row = 0; row <= rows; row++) {
      const x = curve(row - 25, chapter)
      const ice = iceAt(row - 25, chapter)
      for (let i = row * (n + 1); i < (row + 1) * (n + 1); i++) {
        pos.setX(i, x + uv[i * 2])
        regions.setY(i, ice)
      }
    }
    next.setIndex(geo.index)
    next.setAttribute('position', pos)
    next.setAttribute('zone', regions)
    next.computeVertexNormals()
    cache.set(chapter, snapshot(next))
  }
  let current = 0
  return {
    geo, prepare,
    course(chapter: number) {
      if (chapter === current) return
      current = chapter
      prepare(chapter)
      const data = cache.get(chapter)!
      names.forEach((name, i) => {
        const attr = geo.getAttribute(name)
        attr.array.set(data[i])
        attr.needsUpdate = true
      })
      geo.computeBoundingSphere()
    },
    cull(s: number) {
      const row = Math.max(0, Math.floor(s) - 5)
      geo.setDrawRange(row * n * 6, Math.min(rows - row, 320) * n * 6)
    },
  }
}

export function snowMaterial(shadows: T.Texture, light: boolean, tint: T.Vector3) {
  return new T.ShaderMaterial({
    uniforms: {
      firMask: { value: shadows }, tint: { value: tint },
      rider: { value: new T.Vector2() }, power: { value: new T.Vector3() },
    },
    defines: light ? { LIGHT_MODE: 1 } : {},
    vertexShader: `
    attribute vec2 zone;
    varying vec2 q,terrain,atlas;
    varying float dist,sun;
    void main(){
      q=uv;
      terrain=zone;
      atlas=(vec2(position.x,-position.z)+vec2(32.,16.))/vec2(64.,${atlasDepth}.);
      sun=dot(normal,normalize(vec3(-.75,1.,.45)));
      vec4 mv=modelViewMatrix*vec4(position,1.);
      dist=-mv.z;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
    varying vec2 q,terrain,atlas;
    varying float dist,sun;
    uniform sampler2D firMask;
    uniform vec3 tint;
    uniform vec2 rider;
    uniform vec3 power;
    float hash(vec2 p){
       vec3 u=fract(p.xyx*vec3(.1031,.11369,.13787));
       u+=dot(u,u.yzx+19.19);
       return fract((u.x+u.y)*u.z);
    }
    float noise(vec2 p){
       vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
       float near=1.-smoothstep(9.,39.,dist);
       float powder=noise(q*1.52);
       float dune=noise(q*.34+powder*.09);
       float edge=smoothstep(.60,1.04,terrain.x+.13*(powder-.5));
       vec2 track=q+vec2(.28*sin(q.y*.23)+.08*dune,.13*powder);
       float brush=noise(track*vec2(3.3,1.45))*.28+dune*.58+powder*.14;
       float frost=terrain.y*smoothstep(.05,.75,dune+.3-.6*edge);
       float shadow=texture2D(firMask,atlas).a*step(0.,atlas.x)*step(atlas.x,1.);
       float shade=clamp(.22+.67*shadow+.29*edge+(.72-sun)*1.17-.22*dune,0.,.86);
       float facet=mix(brush,floor(brush*8.)*.125,.46);
       vec3 snow=mix(vec3(.758,.78,.971),vec3(1.025,.952,.918),clamp(facet*1.29,0.,1.));
       snow=mix(snow,vec3(.96,.943,1.)+(.16*powder-.065),edge);
       vec3 blue=vec3(.38,.51,.885)+.125*facet;
       vec3 col=mix(snow,blue,shade);
       // Paired, interrupted arcs cut by earlier riders. Analytic antialiasing.
       float line=abs(fract((q.x+.48*sin(q.y*.16)+.93*sin(q.y*.088))*.39)-.5);
       float aa=max(.004,fwidth(line));
       float groove=1.-smoothstep(.004,.008+aa,abs(line-.045));
       col-=vec3(.082,.073,.042)*groove*near*(1.-edge)*smoothstep(.27,.6,dune);
       float glint=smoothstep(.67,.71,noise(q*vec2(.8,1.6)+q.y*.81));
       col=mix(col,vec3(.33,.63,.94)+.15*brush+.13*glint,frost*.84);
       #ifndef LIGHT_MODE
         float chip=noise(q*vec2(13.,7.));
         float crystals=hash(floor(q*62.));
         float furrow=abs(fract(track.x*5.+dune*.35)-.5);
         float worn=smoothstep(.36,.47,furrow)*(1.-edge)*smoothstep(.4,.69,powder);
         col+=near*((chip-.5)*.039+.025*worn+.11*step(.998,crystals));
         col+=smoothstep(.65,.72,brush+.07*chip)*.022;
       #endif
       // The village edge lights in steps with each crown. A charged ice
       // slab changes colour. In the port, show the magnet's actual reach.
       vec2 delta=q-rider;
       float stripe=1.-smoothstep(.012,.036,abs(terrain.x-.79));
       float lamp=1.-smoothstep(.5,1.,abs(mod(q.y,4.)-2.));
       float lit=power.x*stripe*lamp*(1.-smoothstep(10.,49.,delta.y));
       col=mix(col,vec3(1.,.66,.04),lit);
       col=mix(col,vec3(.17,1.,.86)+.26*facet,power.y*frost*.87);
       float field=length(delta);
       float ring=1.-smoothstep(.05,.17,abs(field-(1.34+1.65*power.z)));
       col=mix(col,vec3(.87,.21,.91),power.z*(.15*(1.-step(3.,field))+.76*ring));
       col=mix(col,vec3(.72,.8,.99),smoothstep(16.,178.,dist)*.77);
       gl_FragColor=vec4(col*tint,1.);
    }`,
  })
}
