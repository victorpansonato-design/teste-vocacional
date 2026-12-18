import * as T from 'three'
import type { montarParceiros } from './reliquias.ts'
import { conjuntos } from './conjuntos.ts'
import { apagarHistorico, lerColecao } from './colecao.ts'
import { acessorio, prancha } from './pecas.ts'
import { texture } from './paint.ts'
import './vitrine.css'

export function vitrine(renderer:T.WebGLRenderer, crew:ReturnType<typeof montarParceiros>, reduced:MediaQueryList){
  const dialog=document.querySelector<HTMLDialogElement>('#shelf')!
  const drag=dialog.querySelector<HTMLButtonElement>('#turnPiece')!
  const tabs=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-slot]'))
  const header=dialog.querySelector('header')!
  const footer=dialog.querySelector('footer')!
  document.querySelector('#pieces')!.innerHTML='Minha coleção 3D <b aria-hidden="true">↗</b>'
  dialog.setAttribute('aria-label','Minha coleção 3D')
  dialog.removeAttribute('aria-labelledby')
  header.insertAdjacentHTML('beforebegin',`
    <button id="clearHistory">Apagar histórico</button>
    <div id="collectionCount" class="eyebrow"></div>
    <div id="sets" role="tablist" aria-label="Conjuntos da Lia">
      ${conjuntos.map((_,i)=>`<button role="tab" id="set-${i}" aria-controls="setPanel"></button>`).join('')}
    </div>
    <section id="setPanel" role="tabpanel"></section>
    <dialog id="confirmClear" aria-labelledby="clearTitle" aria-describedby="clearInfo">
      <h2 id="clearTitle">Apagar histórico?</h2>
      <p id="clearInfo">Você perderá os conjuntos e recordes salvos neste navegador. A descida atual continua disponível até jogar de novo.</p>
      <form method="dialog"><button autofocus value="cancel">Cancelar</button><button value="clear">Apagar</button></form>
    </dialog>`)
  const sets=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[role=tab]'))
  const panel=dialog.querySelector<HTMLElement>('#setPanel')!
  const count=dialog.querySelector<HTMLElement>('#collectionCount')!
  const clear=dialog.querySelector<HTMLButtonElement>('#clearHistory')!
  const confirm=dialog.querySelector<HTMLDialogElement>('#confirmClear')!
  const stats=header.querySelector<HTMLElement>('.eyebrow')!
  const title=header.querySelector('h2')!
  panel.append(header,drag,footer)
  header.append(stats)
  panel.insertAdjacentHTML('beforeend','<p id="unlockTip"></p>')
  const hint=panel.querySelector<HTMLElement>('#unlockTip')!
  panel.setAttribute('aria-live','polite')
  footer.querySelector('div')!.setAttribute('role','group')
  footer.querySelector('div')!.setAttribute('aria-label','Peças do conjunto')
  let history:ReturnType<typeof lerColecao>
  let current=-1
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
    title.textContent=kit.nome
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
  function selectSet(index:number){
    pick=index
    const record=history.recordes[index]
    const locked=!record && index!==current
    sets.forEach((button,i)=>{
      button.setAttribute('aria-selected',String(i===index))
      button.tabIndex=i===index?0:-1
    })
    panel.setAttribute('aria-labelledby',sets[index].id)
    panel.tabIndex=locked?0:-1
    hint.hidden=!locked
    drag.hidden=footer.hidden=locked
    if(locked){
      title.textContent='Conjunto secreto'
      stats.textContent='Como ganhar'
      hint.textContent='Complete outras descidas para conhecer mais parceiros. Escolha as atividades que realmente te interessam.'
      return
    }
    stats.textContent=record
      ? `Recordes · ${record.score} ${record.score===1?'coroa':'coroas'} · Melhor série de ${record.best}`
      : 'Só nesta descida'
    show(0)
  }
  function openCollection(index:number){
    current=index
    history=lerColecao()
    const total=history.recordes.filter(Boolean).length
    count.textContent=`Coleção · ${total} de ${sets.length}${history.temporaria?' · Só nesta sessão':''}`
    clear.disabled=!total
    sets.forEach((button,i)=>{
      const locked=!history.recordes[i] && i!==current
      button.textContent=locked?'Dica '+(i+1):conjuntos[i].parceiro
      button.classList.toggle('locked',locked)
      button.setAttribute('aria-label',locked?`Dica ${i+1}, conjunto bloqueado`:`${conjuntos[i].parceiro}, ${conjuntos[i].nome}`)
    })
    selectSet(index)
  }
  sets.forEach((button,i)=>{
    button.onclick=()=>selectSet(i)
    button.onkeydown=e=>{
      const n=sets.length
      const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key]
      if(next===undefined)return
      e.preventDefault()
      e.stopPropagation()
      selectSet(next)
      sets[next].focus()
    }
  })
  clear.onclick=()=>{confirm.returnValue='';confirm.showModal()}
  confirm.onclose=()=>{
    if(confirm.returnValue!=='clear')return
    const erased=apagarHistorico()
    openCollection(current)
    stats.textContent=erased?'Histórico apagado · Só nesta descida':'Sessão limpa · Sem acesso ao armazenamento'
    sets[current].focus()
  }
  tabs.forEach((b,i)=>b.onclick=()=>{ if(pick>=0 && !footer.hidden) show(i) })
  dialog.querySelector<HTMLButtonElement>('#backToScore')!.onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{current=pick=pointer=-1})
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
    if(confirm.open || drag.hidden || sets.includes(e.target as HTMLButtonElement))return
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    interacted=true
    yaw+=e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0
    pitch=T.MathUtils.clamp(pitch+(e.key==='ArrowUp'?-.2:e.key==='ArrowDown'?.2:0),-1.4,1.4)
  }
  return (index:number)=>{
    if(!dialog.open || index<0)return false
    if(index!==current)openCollection(index)
    if(drag.hidden)return true
    const {clientWidth:w,clientHeight:h}=renderer.domElement
    camera.aspect=w/h
    camera.position.z=1.73/(camera.aspect*Math.tan(Math.PI*camera.fov/360))
    camera.updateProjectionMatrix()
    const elapsed=(performance.now()-born)/1000
    const time=reduced.matches?0:elapsed
    handle.position.y=3.46*(.5-(drag.offsetTop+drag.offsetHeight/2)/h)/camera.aspect+.04*Math.sin(2*time)
    handle.rotation.set(pitch,yaw+(interacted?0:.3*Math.sin(time*1.3)),0,'YXZ')
    handle.scale.setScalar(Math.min(1,drag.offsetHeight/(w*.81))*(reduced.matches?1:1-.16*Math.exp(-elapsed*9)))
    if(slot===0){
      const model=handle.children[0]
      crew[pick].animate(model.children.slice(3),time,reduced.matches)
      model.children[2].scale.y=1
    }
    renderer.render(scene,camera)
    return true
  }
}
