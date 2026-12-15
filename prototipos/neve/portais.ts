import * as T from 'three'
import { finish, grade, smooth, type Run } from './run.ts'

// Signed metres keep the rush continuous as the active trail changes at zero.
// Cover just the scenery for the cut. The rider, partner and HUD stay in front.
export function passagem(r: Run) {
  const entrando = r.chapter > 0 && r.s < 30
  const delta = entrando ? r.s : r.s - finish
  return {
    destino: entrando ? r.chapter : r.chapter + 1,
    delta,
    forca: entrando ? 1 - smooth(delta, 1, 17) : r.passagem ? smooth(delta, -26, -1) : 0,
  }
}

export function portais(scene: T.Scene) {
  const base = new T.TorusGeometry(7.85, .21, 5, 12)
  const material = new T.MeshBasicMaterial({ color: 0xffffff })
  const arcos = new T.InstancedMesh(base, material, 16)
  const temp = new T.Object3D()
  const tinta = new T.Color()
  arcos.frustumCulled = false
  scene.add(arcos)
  let anterior = -1
  const params = {
    aspect: { value: 1 }, cor: { value: new T.Color() }, fundo: { value: new T.Color() },
    avanco: { value: 0 }, peso: { value: 0 }, energia: { value: 0 }, movimento: { value: 1 },
  }
  // A faceted aurora rushes out from the vanishing point. Its transparent
  // centre opens first, so the first bend and crowns are readable on exit.
  const tunnel = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: params,
    vertexShader: `
      varying vec2 ponto;
      uniform float aspect;
      void main(){
        ponto=vec2(position.x*aspect,position.y-.19);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 ponto;
      uniform vec3 cor, fundo;
      uniform float avanco, peso, energia, movimento;
      void main(){
        float r=max(.001,length(ponto));
        float a=atan(ponto.y,ponto.x);
        float h=a*11.45916;
        float id=floor(h);
        float seed=fract(sin(id*14.71)*513.747);
        float f=abs(fract(h)-.5);
        float raio=r*(.97+.03*cos(12.*a));
        float z=fract(.42/max(.17,raio)+avanco*.072+seed);
        float linha=(1.-smoothstep(.01,.14,f))*smoothstep(.25,.91,z)*smoothstep(.12,.5,r);
        float faixa=smoothstep(.38,.7,seed)*smoothstep(.18,.82,raio);
        vec3 tinta=mix(cor,fundo,smoothstep(.01,.85,r));
        tinta=mix(tinta,cor,faixa*.58);
        tinta+=vec3(.8,.88,.97)*linha*movimento;
        float iris=smoothstep(.16,1.,peso+(.18*faixa+.13*r)*movimento*peso);
        float vento=energia*(.85*linha+.12*faixa);
        gl_FragColor=vec4(mix(tinta,cor,vento),max(iris,vento));
        #include <colorspace_fragment>
      }`,
  }))
  tunnel.renderOrder = 10
  tunnel.frustumCulled = false
  scene.add(tunnel)

  return (r: Run, aspect: number, reduced: boolean) => {
    const { destino, delta, forca } = passagem(r)
    arcos.visible = r.passagem && r.s > finish - 145
    if (arcos.visible && anterior !== r.chapter) {
      anterior = r.chapter
      for (let i = 0; i < 8; i++) {
        const s = finish - 34 + 5 * i
        temp.position.set(r.center(s), grade(s) + 1.8, -s)
        temp.rotation.set(0, Math.atan((r.center(s - 2) - r.center(s + 2)) / 4), (destino === 1 ? .095 : -.15) * i)
        for (let j = 0; j < 2; j++) {
          const k = j ? .92 : 1
          temp.scale.set(k, destino === 1 ? k : k * (1.12 + .15 * Math.sin(i * 2)), k)
          temp.updateMatrix()
          arcos.setMatrixAt(2 * i + j, temp.matrix)
          tinta.setHex(j ? (destino === 1 ? 0x7fffff : 0xffaeef) : (i % 2 ? 0xffffff : destino === 1 ? 0x29248b : 0x70116e))
          arcos.setColorAt(2 * i + j, tinta)
        }
      }
      arcos.instanceMatrix.needsUpdate = true
      arcos.instanceColor!.needsUpdate = true
    }
    const launch = smooth(r.t, 13.1, 14.13) * (1 - smooth(r.t, 14.13, 15.15))
    const dive = smooth(r.t, 18.2, 19.45) * (1 - smooth(r.t, 19.45, 20.1))
    const energy = reduced ? 0 : Math.max(launch, dive)
    tunnel.visible = forca > 0 || energy > 0
    if (!tunnel.visible) return
    params.aspect.value = aspect
    params.movimento.value = reduced ? 0 : 1
    params.cor.value.setHex(energy ? [0xffeb8a,0x7effff,0xffc5ff][r.chapter] : destino === 1 ? 0x75faff : 0xff99ec)
    params.fundo.value.setHex(destino === 1 ? 0x1538b3 : 0x351779)
    params.peso.value = forca
    params.energia.value = energy
    params.avanco.value = reduced ? 0 : energy ? r.s : delta
  }
}
