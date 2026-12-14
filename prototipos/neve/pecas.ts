import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { texture, crown } from './paint.ts'
import { conjuntos } from './conjuntos.ts'

const pi = Math.PI, gold='#ffad23', night='#15173d', rubber='#292640'
function model() {
  const root=new T.Group()
  function part(geo:T.BufferGeometry, color:string, x:number,y:number,z:number, metal=.08){
    const material=new T.MeshStandardMaterial({color,metalness:metal,roughness:metal>.2?.3:.57})
    const mesh=new T.Mesh(geo,material)
    root.add(mesh)
    mesh.position.set(x,y,z)
    return mesh
  }
  function cord(points:number[][], color:string, radius:number){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    return part(new T.TubeGeometry(path,32,radius,8),color,0,0,0)
  }
  return {root,part,cord}
}
const box=(w:number,h:number,d:number,r=.03)=>new RoundedBoxGeometry(w,h,d,3,r)
const orb=(r:number)=>new T.SphereGeometry(r,32,24)
const ring=(r:number,t:number)=>new T.TorusGeometry(r,t,12,56)
const disc=(r:number,h:number)=>new T.CylinderGeometry(r,r,h,56)
export function acessorio(i:number){
  const {root,part,cord}=model()
  if(i===0){
    for(const side of [-1,1]){
      const x=side*.79
      part(disc(.46,.22),rubber,x,-.19,0).rotation.z=pi/2
      part(disc(.43,.14),night,x*1.19,-.19,0).rotation.z=pi/2
      part(ring(.37,.032),gold,x*1.27,-.19,0,.42).rotation.y=pi/2
      part(orb(.345),night,x*1.27,-.19,0,.22).scale.x=.37
      const led=part(ring(.255,.043),'#18f7ff',x*1.38,-.19,0)
      led.rotation.y=pi/2
      led.material.emissive.set('#0becfa')
      part(box(.12,.48,.17),gold,side*.88,.27,0,.38)
    }
    for(const z of [-.09,.09]) part(new T.TorusGeometry(.86,.083,12,56,pi),night,0,.34,z)
    part(new T.TorusGeometry(.77,.086,12,56,pi),rubber,0,.34,0).scale.z=1.7
    cord([[-.98,-.36,.27],[-.94,-.55,.77],[-.73,-.58,1.02],[-.25,-.49,1.15]],night,.04)
    part(box(.31,.145,.135,.06),night,-.24,-.49,1.15)
    part(box(.12,.04,.025),'#00ffff',-.23,-.49,1.22).material.emissive.set('#22efff')
    root.rotation.set(.21,.82,-.14)
  } else if(i===1){
    const profile=[[0,-.32],[.78,-.32],[.92,-.27],[1.04,-.18],[1.13,-.04],[1.14,.05],[1.08,.15],[.9,.26],[.5,.36],[0,.4]]
    const fabric=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),80)
    const pos=fabric.attributes.position
    for(let j=0;j<pos.count;j++){
      const k=pos.getY(j)+.32
      pos.setX(j,pos.getX(j)-k*.43)
      pos.setY(j,pos.getY(j)+k*.024*Math.sin(10*Math.atan2(pos.getX(j),pos.getZ(j))))
    }
    fabric.computeVertexNormals()
    const hat=part(fabric,'#e51866',0,0,0)
    hat.material.side=T.DoubleSide
    hat.material.roughness=.95
    part(disc(.852,.15),night,0,-.34,0)
    part(ring(.85,.016),gold,0,-.29,0).rotation.x=pi/2
    part(disc(.052,.19),'#c60550',-.36,.44,0).rotation.z=.5
    for(const [x,y,z,r,c] of [[.28,-.05,1.07,.12,gold],[.46,.016,.97,.06,gold],[.18,.09,1.07,.05,gold],[-.5,-.12,1.03,.095,'#12efee'],[-.35,-.035,1.106,.05,'#12efee']] as const)
      part(orb(r),c,x,y,z).scale.z=.48
    root.rotation.set(.26,-.18,.22)
  } else {
    const top=part(box(1.65,.093,1.65),'#0d647b',0,.215,0)
    top.rotation.y=pi/4
    part(box(1.67,.03,1.67),gold,0,.18,0,.3).rotation.y=pi/4
    part(new T.CylinderGeometry(.56,.68,.55,48),'#054256',0,-.12,0)
    part(ring(.672,.022),gold,0,-.39,0).rotation.x=pi/2
    part(orb(.069),gold,0,.29,0,.4)
    cord([[0,.29,0],[.39,.3,.3],[.68,.29,.5],[.78,.09,.51],[.8,-.3,.54]],gold,.023)
    part(orb(.077),gold,.8,-.31,.54,.32)
    for(let j=0;j<16;j++){
      const a=j*pi/8
      cord([[.8,-.34,.54],[.8+.062*Math.sin(a),-.48,.54+.062*Math.cos(a)],[.85+.09*Math.sin(a),-.75,.59+.09*Math.cos(a)]],j%3?gold:'#ffdb50',.022)
    }
    root.rotation.set(.33,-.12,-.13)
  }
  return root
}

// Rounded, upturned nose and tail, concave waist, bevel and two boot bindings.
export function prancha(i:number){
  const {root,part}=model()
  const {cor,fundo,luz}=conjuntos[i]
  const profile=new T.Shape()
  profile.moveTo(-.27,-1.18)
  profile.quadraticCurveTo(-.18,0,-.27,1.18)
  profile.absarc(0,1.18,.27,pi,0,true)
  profile.quadraticCurveTo(.18,0,.27,-1.18)
  profile.absarc(0,-1.18,.27,0,-pi,true)
  const geo=new T.ExtrudeGeometry(profile,{depth:.042,curveSegments:32,bevelSegments:3,bevelThickness:.012,bevelSize:.012})
  const {position:p,uv}=geo.attributes
  for(let j=0;j<p.count;j++){
    const y=p.getY(j)
    p.setZ(j,p.getZ(j)-Math.max(0,Math.abs(y)-1.06)**2*1.06)
    uv.setXY(j,.5+p.getX(j)/.57,.5+y/2.96)
  }
  geo.computeVertexNormals()
  const graphic=texture(256,1280,c=>{
    c.fillStyle=i===1?'#ed146e':fundo
    c.fillRect(0,0,256,1280)
    c.save()
    c.translate(128,640)
    c.rotate(-pi/2)
    if(i===0){
      for(let j=0;j<6;j++){
        const y=j*38-90,x=185-j*128
        c.lineWidth=10
        c.strokeStyle=j%2?luz:cor
        c.beginPath(); c.moveTo(-660,y); c.lineTo(x-55,y); c.lineTo(x,y-36); c.lineTo(x+90,y-36); c.stroke()
        c.beginPath(); c.arc(x+95,y-36,12,0,2*pi); c.stroke()
      }
    } else if(i===1){
      for(let j=0;j<22;j++){
        c.strokeStyle=[fundo,'#fcfe38','#27ebff'][j%3]
        c.lineWidth=j%4*6+3
        c.beginPath(); c.moveTo(-600+14*j,100-9*j); c.lineTo(220+74*Math.sin(j),-50+48*Math.cos(j)); c.stroke()
      }
    } else {
      for(let j=0;j<44;j++){
        c.fillStyle=j%3?luz:cor
        c.beginPath(); c.arc(312*Math.sin(5*j),106*Math.cos(3*j),j%5+1,0,2*pi); c.fill()
      }
      for(const [j,col] of [cor,luz,'#fff'].entries()){
        c.fillStyle=col
        c.beginPath(); c.moveTo(-560,120-j*72); c.quadraticCurveTo(-230,100-j*62,265,-60); c.quadraticCurveTo(-140,160-j*64,-560,120-j*72); c.fill()
      }
    }
    crown(c,455,0,1.58)
    c.restore()
  })
  const deck=new T.Mesh(geo,[new T.MeshStandardMaterial({map:graphic,roughness:.43}),new T.MeshStandardMaterial({color:cor})])
  root.add(deck)
  for(const s of [-1,1]){
    const binding=new T.Group()
    binding.position.set(0,s*.49,-.05)
    binding.rotation.z=s*.28
    root.add(binding)
    binding.add(part(box(.54,.28,.08),night,0,0,0))
    binding.add(part(box(.09,.27,.34),cor,-.25,0,-.13))
    for(const x of [-.09,.17]){
      const strap=part(new T.TorusGeometry(.13,.03,8,28,pi),gold,x,0,-.04)
      strap.rotation.y=pi/2
      strap.rotation.x=-pi/2
      binding.add(strap)
    }
  }
  root.rotation.z=-.63
  return root
}
