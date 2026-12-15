import { decisoes } from './interesses.ts'
import { gems } from './run.ts'
import { pistas } from './travessia.ts'
import { classica } from './conjuntos.ts'
import picture from './texturas/lia.webp'


// Original photos and credits live in public/jogo/escolhas/creditos.json.
const fotos = import.meta.glob<string>('../../public/jogo/escolhas/*.webp', { eager: true, import: 'default' })
export const foto = (nome: string) => fotos['../../public/jogo/escolhas/' + nome + '.webp']
const svg = (paths: string) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + paths + '</svg>'
const crown = svg(
  '<path fill="currentColor" d="M2 11l13 8L24 4l9 15 13-8-6 24c-11-3-21-3-32 0zM9 38q15-4 30 0v4q-15-4-30 0z"/>',
)
const volume = svg(
  '<path fill="currentColor" d="M5 18h9L26 8v32L14 30H5Z"/><path stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" d="M31 16q7 8 0 16m6-22q13 14 0 28"/>',
)
const check = svg('<path d="M10 24l9 9 19-20" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>')
const play = svg('<path fill="currentColor" d="M14 11q0-6 6-3l21 13q4 3 0 6L20 40q-6 3-6-3Z"/>')
const compass = svg('<circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="3.5"/><path fill="currentColor" fill-rule="evenodd" d="M35 13 28 28 13 35 20 20ZM27 24a3 3 0 1 0-6 0 3 3 0 1 0 6 0"/>')
const chevrons = svg('<path d="M6 6h10l12 18-12 18H6l12-18zm17 0h10l12 18-12 18H23l12-18z" fill="currentColor"/>')
const replay = svg('<path d="M9 19a16 16 0 1 1 1 13M9 7v13h13" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
export function hud() {
  const el = document.querySelector('main')!
  el.innerHTML = `
 <button id="exitGame" hidden>‹ Jogos</button>
 <div id="hudbar">
  <div class="user"><img src="${picture}" alt=""><div class="badge"><div><small>PISTA</small> <span id="stage">1/3</span></div><div class="meter"><i></i><i></i><i></i><i></i></div></div></div>
  <div id="coins" class="badge">${crown} <b id="count">0</b><small>/ ${gems.length * pistas.length}</small><span id="streak" hidden></span></div>
  <button id="sound" aria-label="Som">${volume}</button>
  <button id="pause" aria-label="Pausar">${svg('<path fill="currentColor" d="M12 10h9v28h-9zm15 0h9v28h-9z"/>')}</button>
 </div>
 <div id="start" class="screen bottom">
   <div class="cover" aria-hidden="true"></div>
   <div class="eyebrow"><span></span>ROTA RADICAL<span></span></div>
   <h1>ALTITUDE</h1>
   <button id="look" aria-pressed="false">Ver a pista</button>

   <button class="cta" id="play" disabled><span>Carregando…</span>${play}</button>
 </div>
 <div id="ride" class="screen" hidden>
   <div id="turbo">
     <svg viewBox="0 0 30 44" aria-hidden="true"><path d="M14 2H28L17 18H27L4 42L11 24H2Z"/></svg>
     <strong>TURBO</strong><b>0/5</b>
     <div aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
   </div>
   <div id="hint">Segure as setas<br>para virar</div>
   <div id="pad" role="group" aria-label="Direção">
     <button id="esquerda" aria-label="Virar à esquerda" aria-keyshortcuts="ArrowLeft A">${chevrons}</button>
     <button id="direita" aria-label="Virar à direita" aria-keyshortcuts="ArrowRight D">${chevrons}</button>
   </div>

 </div>
 <div id="call" aria-live="polite"></div>
 <div id="question" class="screen bottom" hidden>
  <div class="eyebrow"><span></span><b id="mission"></b><span></span></div>
  <h2 id="invite" tabindex="-1" aria-live="polite"></h2>
  <div class="answers" role="group" aria-labelledby="invite">${decisoes[0].opcoes.map((c) => `
    <button class="answer" aria-pressed="false">
      <img src="${foto(c.foto)}" alt="" draggable="false">
      <span class="choice-check">${check}</span>
      <span class="caption">${c.texto}</span>
    </button>`).join('')}</div>
  <button id="accept" disabled class="cta"><span>Escolha uma foto</span>${check}</button>
 </div>
 <div id="destino" role="status" hidden><small id="etapa"></small><strong></strong></div>
 <div id="finish" class="screen bottom" hidden>
   <div id="trophy" class="patch" ${classica?'':'hidden'}></div>
   <div class="eyebrow">3 PISTAS · 8 ESCOLHAS</div><h2 id="skin"></h2>
   <p id="impact"></p><div id="result"></div>
   <button id="perfil" class="cta"><span>Ver meus interesses</span>${compass}</button>
   <div class="mais"><button id="pieces" ${classica?'hidden':''}>Ver peças em 3D <b>↗</b></button>
   <button id="again">Jogar de novo <b>↻</b></button></div>
 </div>
 <dialog id="shelf" aria-labelledby="collection-title">
   <button id="backToScore">‹ Resultado</button>
   <header><div class="eyebrow">EQUIPAMENTO DA LIA</div><h2 id="collection-title"></h2></header>
   <button id="turnPiece" aria-label="Girar peça em 3D" aria-describedby="tip3d"></button>
   <footer>
     <h3 aria-live="polite"></h3><p id="tip3d">Arraste para girar ou use as setas</p>
     <div><button data-slot="0">Parceiro</button><button data-slot="1">Prancha</button><button data-slot="2">Acessório</button></div>
   </footer>
 </dialog>
 <div id="break" class="screen" role="dialog" aria-modal="true" aria-labelledby="pause-title" hidden>
  <div class="pass">
    <div class="summit">
      <img src="${picture}" alt="">
      <div class="pass-title"><span>ALTITUDE</span><h2 id="pause-title">PAUSA</h2></div>
    </div>
    <div class="pass-body">
      <div class="stats"><span><span id="trecho"></span> <strong id="progress"></strong></span><span>${crown}<strong id="haul"></strong> / ${gems.length}</span></div>
      <div class="track"><i></i></div>
      <button id="resume" class="cta"><span>Continuar</span>${play}</button>
      <button id="restart" class="action">${replay} Recomeçar</button>
      <button id="skip">Sair do treino</button>
      <button id="praticar" hidden>Refazer treino</button>
    </div>
  </div>
 </div>`
}
