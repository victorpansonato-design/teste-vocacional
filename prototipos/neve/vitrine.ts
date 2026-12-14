import * as T from 'three'
import type { montarParceiros } from './reliquias.ts'
import { conjuntos } from './conjuntos.ts'
import { acessorio, prancha } from './pecas.ts'
import { texture } from './paint.ts'
import './vitrine.css'

export function vitrine(renderer:T.WebGLRenderer, crew:ReturnType<typeof montarParceiros>, reduced:MediaQueryList){
  const dialog=document.querySelector<HTMLDialogElement>('#shelf')!
  const drag=dialog.querySelector<HTMLButtonElement>('#turnPiece')!
  const tabs=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-slot]'))
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(42,1,.1,40)
  const handle=new T.Group()
  const key=new T.DirectionalLight('#fff4e1',2.3)
  const rim=new T.DirectionalLight('#9ee8ff',3.5)
  key.position.set(3,5,4)
  rim.position.set(-3,2,-4)
  scene.add(handle,new T.HemisphereLight('#fff','#b29be2',1.7),key,rim)
  const items=new Map<number,T.Group>()
  const backdrops=new Map<number,T.Texture>()
  let pick=-1, slot=0, yaw=0, pitch=0, pointer=-1, lastX=0, lastY=0, born=0, interacted=false
  function show(n:number){
    slot=n
    const kit=conjuntos[pick]
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
    dialog.querySelector('h2')!.textContent=kit.nome
    dialog.querySelector('h3')!.textContent=[kit.parceiro,'Prancha '+kit.nome,['Headset','Boina de artista','Capelo'][pick]][n]
    const k=pick*3+n
    if(!items.has(k)){
      // Only copy the display hierarchy. The live mascot keeps its own transforms.
      const model=n===0?crew[pick].pivot.clone():n===1?prancha(pick):acessorio(pick)
      if(!n) model.scale.setScalar([1.24,1.75,1.94][pick])
      items.set(k,model)
    }
    handle.clear().add(items.get(k)!)
    if(!backdrops.has(pick)) backdrops.set(pick,texture(512,1024,c=>{
      const grad=c.createRadialGradient(256,486,24,256,486,498)
      grad.addColorStop(0,kit.cor)
      grad.addColorStop(.64,kit.fundo)
      grad.addColorStop(1,'#061333')
      c.fillStyle=grad
      c.fillRect(0,0,512,1024)
      c.strokeStyle='#ffffff44'
      c.lineWidth=1.5
      for(const r of [212,219,298]){
        c.beginPath(); c.arc(256,486,r,0,Math.PI*2); c.stroke()
      }
      c.fillStyle='#ffffff33'
      for(let y=0;y<1024;y+=10)for(let x=0;x<512;x+=10){
        const d=Math.hypot(x-256,y-486)
        if(d<220 || d>398)continue
        c.beginPath(); c.arc(x,y,Math.max(.1,2-(d-220)/100),0,Math.PI*2); c.fill()
      }
    }))
    scene.background=backdrops.get(pick)!
    yaw=pitch=0
    interacted=false
    born=performance.now()
  }
  tabs.forEach((b,i)=>b.onclick=()=>{ if(pick>=0) show(i) })
  dialog.querySelector<HTMLButtonElement>('#backToScore')!.onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{pick=pointer=-1})
  let moved=false
  drag.onpointerdown=e=>{
    if(pointer>=0)return
    drag.setPointerCapture(e.pointerId)
    pointer=e.pointerId
    moved=false
    lastX=e.clientX
    lastY=e.clientY
  }
  drag.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    moved=true
    interacted=true
    yaw+=(e.clientX-lastX)*.018
    pitch=T.MathUtils.clamp(pitch+(e.clientY-lastY)*.015,-1.4,1.4)
    lastX=e.clientX
    lastY=e.clientY
  }
  drag.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=-1}
  drag.onclick=e=>{if(e.detail===0 || !moved){interacted=true;yaw+=Math.PI/4}}
  dialog.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    interacted=true
    yaw+=e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0
    pitch=T.MathUtils.clamp(pitch+(e.key==='ArrowUp'?-.2:e.key==='ArrowDown'?.2:0),-1.4,1.4)
  }
  return (index:number)=>{
    if(!dialog.open || index<0)return false
    if(index!==pick){pick=index;show(0)}
    const {clientWidth:w,clientHeight:h}=renderer.domElement
    camera.aspect=w/h
    camera.position.z=1.73/(camera.aspect*Math.tan(Math.PI*camera.fov/360))
    camera.updateProjectionMatrix()
    const elapsed=(performance.now()-born)/1000
    const time=reduced.matches?0:elapsed
    handle.position.y=.075/camera.aspect+.04*Math.sin(2*time)
    handle.rotation.set(pitch,yaw+(interacted?0:.3*Math.sin(time*1.3)),0,'YXZ')
    handle.scale.setScalar(reduced.matches?1:1-.16*Math.exp(-elapsed*9))
    if(slot===0){
      const model=handle.children[0]
      crew[pick].animate(model.children.slice(3),time,reduced.matches)
      model.children[2].scale.y=1
    }
    renderer.render(scene,camera)
    return true
  }
}
