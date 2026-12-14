import * as T from 'three'
import { smooth } from './run.ts'
import type { conjuntos } from './conjuntos.ts'

// A moving foil highlight follows the cloth, in local UVs independent of the atlas.
// The two halves of each ribbon pass behind and in front of the ink silhouette.
export function envolver(scene:T.Scene, ink:T.MeshBasicMaterial) {
  const phase = { value: -1 }
  const fabric = { value: new T.Vector2(0, 0) }
  const dye = { value: new T.Color() }
  ink.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { phase, dye, fabric })
    shader.vertexShader = 'varying vec2 cel;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\ncel=uv;')
    shader.fragmentShader = 'varying vec2 cel; uniform float phase; uniform vec3 dye; uniform vec2 fabric;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      // Mask the saturated cyan and violet fabric in linear light. Warm
      // skin, gold braid rings and the ink keyline remain the original art.
      vec3 c = diffuseColor.rgb;
      if (fabric.x > .5 && fabric.x < 1.5 && fabric.y != 0.) {
        float mask = smoothstep(.015,.16,min(c.g,c.b)-c.r);
        vec3 tint = fabric.y == 1. ? vec3(c.b,c.r,c.g*.76) : vec3(c.r,c.b*1.04,c.g*.34);
        diffuseColor.rgb = mix(c,tint,mask*.92);
      } else if (fabric.x > 1.5 && fabric.y != 1.) {
        float mask = smoothstep(.008,.11,c.b-c.g);
        vec3 tint = fabric.y == 0. ? vec3(c.b,c.r*.55,c.g) : vec3(c.g,c.b*.89,c.r*.39+c.b);
        diffuseColor.rgb = mix(c,tint,mask*.95);
      }
      if(phase >= 0.0){
        float d = abs(cel.y - .32*(cel.x-.5) - (phase*1.6-.3));
        float gleam = 1.0-smoothstep(.0,.22,d);
        diffuseColor.rgb=mix(diffuseColor.rgb, dye, gleam*.62) + vec3(.86)*pow(gleam,5.);
      }`)
  }
  const orbit = new T.Group()
  scene.add(orbit)
  for(const front of [false,true]) {
    const material = new T.ShaderMaterial({
      transparent:true, side:T.DoubleSide, depthTest:false, depthWrite:false,
      uniforms:{phase, dye, frontSide:{value:front}},
      vertexShader:`
        uniform float phase;
        varying vec3 section;
        void main(){
          float u=uv.x;
          float angle=12.56637*(u-phase*.82);
          float rad=(.49+.055*sin(phase*3.14159))*(.7+.3*sin(3.14159*u));
          float width=.048*sin(3.14159*u);
          vec3 p=vec3(rad*cos(angle), (u-.5)*.97+(uv.y-.5)*width,rad*.47*sin(angle));
          p.y+=p.x*.25;
          section=vec3(uv,p.z);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 section;
        uniform float phase;
        uniform bool frontSide;
        uniform vec3 dye;
        void main(){
          if((section.z>0.)!=frontSide) discard;
          float v=abs(section.y-.5);
          float a=(1.-smoothstep(.16,.5,v))*(1.-smoothstep(.07,.46,abs(section.x-phase)));
          a*=smoothstep(0.,.12,phase)*(1.-smoothstep(.82,1.,phase));
          gl_FragColor=vec4(mix(vec3(1.),dye,smoothstep(0.,.19,v)),a*.96);
          #include <colorspace_fragment>
        }`,
    })
    material.forceSinglePass = true
    const band=new T.Mesh(new T.PlaneGeometry(1,1,96,1),material)
    band.frustumCulled=false
    band.renderOrder=front?13:11
    orbit.add(band)
  }
  return (figure:T.Mesh,t:number,kit:typeof conjuntos[number] | undefined,reduced:boolean,stage:number,pick:number)=>{
    fabric.value.set(stage,pick)
    orbit.visible=!!kit && !reduced && t>16.15 && t<16.91
    if(!orbit.visible || !kit){ phase.value=-1; return }
    phase.value=smooth(t,16.15,16.91)
    dye.value.set(kit.luz)
    orbit.position.copy(figure.position)
    orbit.quaternion.copy(figure.quaternion)
    orbit.scale.copy(figure.scale)
  }
}
