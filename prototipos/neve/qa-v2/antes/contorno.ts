import * as T from 'three'
import { choices, Run } from './run.ts'

// A single contour around the projected silhouette. Individual joints never get white seams.
export function inkPass(renderer: T.WebGLRenderer, root: T.Group, lights: T.Light[]) {
  const layer = new T.Scene()
  layer.add(root, ...lights.map((light) => light.clone()))
  const rt = new T.WebGLRenderTarget(1, 1, { samples: 2 })
  const overlay = new T.Scene()
  const uniforms = {
    frame: { value: rt.texture },
    pixel: { value: new T.Vector2() },
    flash: { value: 0 },
    tint: { value: new T.Color() },
  }
  const ink = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D frame; uniform vec2 pixel; uniform float flash;
      uniform vec3 tint; varying vec2 v;
      void main(){
        vec4 p=texture2D(frame,v);
        float a=0., inner=1.;
        for(int i=0;i<8;i++){
          float t=float(i)*.785398;
          vec2 d=vec2(cos(t),sin(t))*pixel;
          a=max(a,texture2D(frame,v+d).a);
          if(p.a>.001 && i%2==0) inner=min(inner,texture2D(frame,v+d*.36).a);
        }
        if(a+p.a<.01) discard;
        vec3 body=p.rgb/max(.01,p.a);
        body=mix(vec3(.009,.004,.023),body,.18+.82*inner);
        body=mix(body,mix(tint,vec3(1.),.7),flash);
        gl_FragColor=vec4(mix(vec3(1.),body,p.a),max(p.a,a));
        #include <colorspace_fragment>
      }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), ink)
  quad.frustumCulled = false
  overlay.add(quad)
  return (camera: T.Camera, r: Run, reduced: boolean) => {
    const { width: w, height: h } = renderer.domElement
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h)
    const stroke = Math.max(1.6, Math.min(w, h) * 0.0045)
    uniforms.pixel.value.set(stroke / w, stroke / h)
    uniforms.flash.value = reduced ? 0 : 0.83 * Math.exp(-(((r.t - 16.54) / 0.079) ** 2))
    uniforms.tint.value.set(choices[r.pick]?.light ?? '#fff')
    renderer.setRenderTarget(rt)
    renderer.setClearColor(0, 0)
    renderer.render(layer, camera)
    renderer.setRenderTarget(null)
    renderer.autoClear = false
    renderer.render(overlay, camera)
    renderer.autoClear = true
  }
}
