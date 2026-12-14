import { choices } from './run.ts'
import picture from './texturas/lia.webp'
const svg = (paths: string) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + paths + '</svg>'
const crown = svg(
  '<path fill="currentColor" d="M2 11l13 8L24 4l9 15 13-8-6 24c-11-3-21-3-32 0zM9 38q15-4 30 0v4q-15-4-30 0z"/>',
)
const volume = svg(
  '<path fill="currentColor" d="M5 18h9L26 8v32L14 30H5Z"/><path stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" d="M31 16q7 8 0 16m6-22q13 14 0 28"/>',
)
export function hud() {
  const el = document.querySelector('main')!
  el.innerHTML = `
 <div id="hudbar">
  <div class="user"><img src="${picture}" alt=""><div class="badge">Lia<div class="meter"><i></i><i></i><i></i><i></i></div></div></div>
  <div id="coins" class="badge">${crown} <b id="count">0</b><small>/ 30</small></div>
  <button id="sound" aria-label="Som">${volume}</button>
  <button id="pause" aria-label="Pausar">${svg('<path fill="currentColor" d="M12 10h9v28h-9zm15 0h9v28h-9z"/>')}</button>
 </div>
 <div id="start" class="screen bottom">
   <div class="cover" aria-hidden="true"></div>
   <div class="eyebrow"><span></span>ROTA RADICAL<span></span></div>
   <h1>ALTITUDE</h1>
   <button id="look" aria-pressed="false">Ver a pista</button>
   <button class="cta" id="play" disabled>Carregando…</button>
 </div>
 <div id="ride" class="screen" hidden>
   <div id="hint">Arraste para fazer a curva</div>
   <div id="pad"><span id="thumb"></span></div>

 </div>
 <div id="call" aria-live="polite"></div>
 <div id="question" class="screen bottom" hidden>
  <div class="eyebrow">FESTA DAS LUZES</div>
  <h2>A vila vai acender hoje.<br>Que parte você quer fazer?</h2>
  <div class="answers">${choices.map((c, i) => `<button class="answer" aria-pressed="false" style="--color:${c.color};--light:${c.light}"><span class="orb"><i class="patch" style="--index:${i}"></i></span>${c.title}</button>`).join('')}</div>
  <button id="accept" disabled class="cta">Confirmar</button>
 </div>
 <div id="finish" class="screen bottom" hidden>
   <div id="trophy" class="patch"></div>
   <div class="eyebrow">DESCIDA COMPLETA</div><h2 id="skin"></h2>
   <p id="impact"></p><div id="result"></div>
   <button id="again" class="cta">Descer de novo <b>↻</b></button>
 </div>
 <div id="break" class="screen" hidden>
  <h2>Pausa</h2><button id="resume" class="cta">Continuar</button>
  <button id="restart">Recomeçar</button>
 </div>`
}
