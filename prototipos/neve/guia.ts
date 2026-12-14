import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { Orbe } from '../../src/components/orbe/Orbe'
import { clamp } from './run.ts'
import './guia.css'

const tips = [
  ['Faça sua curva', 'Arraste para os lados em qualquer ponto da pista. Solte para voltar ao centro.'],
  ['Carregue o turbo', 'Pegue cinco coroas seguidas para acelerar automaticamente. Se perder uma, a contagem recomeça.'],
  ['Escolha no ar', 'O salto é automático. Toque na foto que mais combina com você e confirme para mudar o visual da Lia.'],
]
export function teach(nina: boolean, done: () => void) {
  const dialog = document.createElement('dialog')
  dialog.id = 'lesson'
  dialog.setAttribute('aria-labelledby','topic')
  dialog.innerHTML = `
    <header><strong>${nina?'Nina':'Theo'} • Guia de pista</strong><button id="skip">Pular</button></header>
    <div id="skyOrb"></div>
    <div class="lesson-card">
      <div class="marks" aria-hidden="true"><i></i><i></i><i></i></div>
      <div aria-live="polite"><h2 id="topic"></h2><p></p></div>
      <div class="try">
        <div id="trail" role="slider" tabindex="0" aria-label="Treine a direção arrastando ou usando as setas" aria-valuemin="-100" aria-valuemax="100">
          <b>‹</b><span></span><b>›</b>
        </div>
        <div class="sample" hidden></div>
        <div class="preview" hidden></div>
      </div>
      <button id="nextTip" class="cta"></button>
    </div>`
  document.getElementById('portrait')!.appendChild(dialog)
  const orb = createRoot(dialog.querySelector('#skyOrb')!)
  const next = dialog.querySelector<HTMLButtonElement>('#nextTip')!
  const trail = dialog.querySelector<HTMLElement>('#trail')!
  const sample = dialog.querySelector<HTMLElement>('.sample')!
  const preview = dialog.querySelector<HTMLElement>('.preview')!
  let step = 0
  for(const el of document.querySelectorAll('.answer img')) preview.append(el.cloneNode())
  for(let i=0;i<5;i++) sample.append(document.querySelector('#coins svg')!.cloneNode(true))
  function drive(value:number) {
    const x=clamp(value,-1,1)
    trail.style.setProperty('--dx',String(x))
    trail.setAttribute('aria-valuenow',String(Math.round(100*x)))
  }
  function move(e:PointerEvent) {
    const b=trail.getBoundingClientRect()
    drive((e.clientX-b.left-b.width/2)/(b.width*.33))
  }
  trail.onpointerdown=e=>{trail.setPointerCapture(e.pointerId);move(e)}
  trail.onpointermove=e=>{if(trail.hasPointerCapture(e.pointerId)) move(e)}
  trail.onlostpointercapture=()=>drive(0)
  trail.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')drive(e.key==='ArrowLeft'?-1:1)}
  trail.onkeyup=()=>drive(0)
  function update() {
    dialog.querySelector('#topic')!.textContent=tips[step][0]
    dialog.querySelector('p')!.textContent=tips[step][1]
    dialog.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',i<=step))
    trail.hidden=step!==0
    sample.hidden=step!==1
    preview.hidden=step!==2
    next.textContent=step===2?'Começar a descida':'Próximo  »'
    dialog.querySelector('#skip')!.textContent=step===2?'Rever':'Pular'
  }
  function finish() {
    dialog.close()
    orb.unmount()
    dialog.remove()
    done()
  }
  next.onclick=()=>{if(step===2)finish();else{step++;update()}}
  dialog.querySelector<HTMLButtonElement>('#skip')!.onclick=()=>{if(step===2){step=0;update()}else finish()}
  dialog.oncancel=e=>{e.preventDefault();finish()}
  drive(0)
  update()
  dialog.showModal()
  next.focus()
  orb.render(createElement(Orbe,{estado:'ocioso',nivelGuia:()=>0,nivelMic:()=>0,tamanho:Math.round(Math.min(innerHeight*.172, innerWidth*.33,148)),paleta:nina?'rosa':'azul'}))
}
