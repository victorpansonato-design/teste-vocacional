import { studio } from './studio.ts'
import { classica, conjuntos } from './conjuntos.ts'
import { gateS } from './ambiente.ts'
import { criarGuia } from './guia.ts'
import { Treino } from './treino.ts'
import { registrarConquista } from './colecao.ts'
import { world } from './world.ts'
import { PhysicsClock, Run, choices, clamp, landingTime, finish, turboRule } from './run.ts'
import { hud } from './hud.ts'
import { synth } from './sound.ts'
import './style.css'

import { magic } from './magia.ts'
hud()
const frameHost = window.frameElement as HTMLIFrameElement | null
const embedded = frameHost?.dataset.jogo === 'altitude'
const atelier = !embedded && new URLSearchParams(location.search).has('atelier')
const nina = frameHost?.dataset.guia === 'nina'
const rewardFX = magic()
const get = (id: string) => document.getElementById(id)!
const btn = (id: string) => get(id) as HTMLButtonElement
const canvas = get('alps') as HTMLCanvasElement
const options = Array.from(document.querySelectorAll<HTMLButtonElement>('.answer'))
const bars = Array.from(document.querySelectorAll<HTMLElement>('.meter i'))
const turbo = get('turbo')
const cells = Array.from(turbo.querySelectorAll('i'))
const progress = turbo.querySelector('b')!
const clock = new PhysicsClock()
const wall = new PhysicsClock()
const guia = criarGuia(nina)
let treino = new Treino()
let dragged = false
let downX = 0
const acceptLabel = get('accept').querySelector('span')!
let r = new Run(),
  paused = false,
  started = false,
  muted = frameHost?.dataset.mudo === 'true',
  selected = -1,
  touch = -1,
  anchor = 0,
  travel = 1
let audio: ReturnType<typeof synth> | undefined
let frozen = false
let message = '',
  until = 0,
  lastScore = -1,
  flash = 0
function announce(text: string, duration = 1) {
  message = text
  until = r.age + duration
}
const keys = new Set<string>()
function release() {
  touch = -1
  dragged = false
  keys.clear()
  r.input = 0
}
btn('look').onclick = () => {
  const inspect = document.body.classList.toggle('inspect')
  btn('look').setAttribute('aria-pressed', String(inspect))
  btn('look').textContent = inspect ? 'Voltar à capa' : 'Ver a pista'
}
function start(praticar = false) {
  treino = new Treino()
  if (!praticar) treino.dispensar()
  wall.carry = 0
  acceptLabel.textContent = 'Escolha uma foto'
  if (document.body.classList.contains('inspect')) btn('look').click()
  if (!audio)
    try {
      audio = synth()
    } catch {
      get('sound').hidden = true
    }
  audio?.resume()
  audio?.mute(muted)
  r = new Run()
  clock.carry = 0
  started = true
  paused = false
  release()
  message = ''
  until = 0
  flash = 0
  selected = -1
  options.forEach((o) => o.setAttribute('aria-pressed', 'false'))
  btn('accept').disabled = true
  audio?.hit()
  sync()
}
function pause() {
  if (!started || r.done) return
  release()
  treino.interromper()
  paused = !paused
  if (paused) {
    audio?.pause()
    if (embedded) get('break').append(get('exitGame'))
    get('break').hidden = false
    const progress = Math.floor(100 * r.s / finish) + '%'
    get('progress').textContent = progress
    get('haul').textContent = String(r.score)
    get('break').style.setProperty('--progress', progress)
    btn('resume').focus({ preventScroll: true })
  } else {
    audio?.resume()
    btn('resume').blur()
  }
  sync()
}
function sync() {
  rewardFX.draw(r)
  const waiting = r.waiting
  get('call').classList.toggle('reward', r.flying)
  get('pad').classList.toggle('assisted', r.assist > 0.5)
  get('hudbar').hidden = r.done || paused
  get('hudbar').classList.toggle('lobby', !started || waiting)
  get('portrait').style.setProperty('--skin', r.change > 0.47 ? choices[r.pick].color : '#ffca0a')
  get('start').hidden = started
  if (!paused && embedded && get('exitGame').parentElement !== get('hud')) get('hud').append(get('exitGame'))
  get('exitGame').hidden = !embedded || (started && !paused && !r.done)
  get('ride').hidden = !started || waiting || r.done || r.flying || paused
  guia(treino, r.s, r.boosting, !get('ride').hidden)
  get('skip').hidden = !treino.ativo
  get('praticar').hidden = treino.ativo
  get('question').hidden = !waiting || paused
  get('break').hidden = !paused
  get('finish').hidden = !r.done
  get('pause').hidden = !started
  get('hint').hidden = treino.ativo || r.t > 3.45 || r.t < 0.8 || r.touches > 0
  turbo.hidden = treino.esperando || (!get('hint').hidden && !r.boosting)
  const filled = r.boosting ? Math.ceil(r.turboTime / turboRule.seconds * cells.length) : Math.round(r.charge * cells.length)
  const status = r.boosting ? 'ATIVO' : filled + '/' + turboRule.chain
  if (progress.textContent !== status) {
    progress.textContent = status
    turbo.classList.toggle('active', r.boosting)
  }
  cells.forEach((cell, i) => cell.classList.toggle('lit', i < filled))
  const label = started && !waiting && !r.done && !paused && r.age < until && (!r.flying || r.t > 16.46) ? message : ''
  if (get('call').textContent !== label) get('call').textContent = label
  if (r.score !== lastScore) {
    lastScore = r.score
    get('count').textContent = String(r.score)
    get('streak').textContent = r.streak + ' em série'
  }
  get('coins').classList.toggle('flash', flash > r.age)
  get('streak').hidden = r.streak < 2 || r.age > flash + 0.85 || r.flying || r.waiting
  get('thumb').style.transform = 'translateX(' + r.input * 42 + '%)'

  bars.forEach((b, i) => b.classList.toggle('empty', i + 1 > Math.min(4, Math.floor(r.t / 7.5) + 1)))
}
function select(i: number) {
  if (!r.waiting || paused) return
  selected = i
  options.forEach((o, j) => o.setAttribute('aria-pressed', String(i === j)))
  acceptLabel.textContent = 'Confirmar escolha'
  btn('accept').disabled = false
  audio?.chime(i)
}
options.forEach((o, i) => (o.onclick = () => select(i)))
btn('accept').onclick = () => {
  if (paused || !r.choose(selected)) return
  rewardFX.from(options[selected].querySelector('img')!, selected)
  audio?.reward(selected)
  announce(classica ? choices[selected].name : conjuntos[selected].nome, 1.54)
  release()
  sync()
}
btn('sound').onclick = () => {
  muted = !muted
  audio?.mute(muted)
  get('sound').classList.toggle('muted', muted)
  btn('sound').setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar')
  btn('sound').blur()
}
btn('exitGame').onclick = () => {
  if (!embedded) return
  audio?.pause()
  parent.postMessage({type:'altitude:sair', muted}, location.origin)
}
btn('play').onclick = btn('praticar').onclick = () => start(true)
btn('again').onclick = () => start()
btn('restart').onclick = () => start(treino.ativo)
btn('skip').onclick = () => {
  if (paused && treino.ativo) {
    treino.dispensar()
    pause()
  }
}
btn('pause').onclick = btn('resume').onclick = pause
const playing = () => started && !paused && !r.done && !r.flying
canvas.onpointerdown = (e) => {
  if (!playing() || touch !== -1) return
  const pad = get('pad').getBoundingClientRect()
  const onPad = Math.hypot(e.clientX - pad.x - pad.width / 2, e.clientY - pad.y - pad.height / 2) <= pad.width * 0.6
  anchor = onPad ? pad.x + pad.width / 2 : e.clientX
  travel = onPad ? pad.width * 0.43 : Math.min(88, canvas.clientWidth * 0.14)
  downX = e.clientX
  dragged = false
  touch = e.pointerId
  if (embedded) audio?.resume()
  canvas.setPointerCapture(touch)
  move(e)
}
function move(e: PointerEvent) {
  if (touch !== e.pointerId || !playing()) return
  if (Math.abs(e.clientX - downX) >= 5) dragged = true
  r.input = clamp((e.clientX - anchor) / travel, -1, 1)
  if (Math.abs(r.input) > 0.12) r.touches++
}
canvas.onpointermove = move
canvas.onlostpointercapture =
  canvas.onpointerup =
  canvas.onpointercancel =
    (e) => {
      if (e.pointerId !== touch) return
      if (e.type === 'pointerup') treino.soltar(dragged ? r.input : 0)
      else treino.interromper()
      release()
    }
function direction() {
  r.input =
    Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
}
window.addEventListener('keydown', (e) => {
  if (atelier || e.repeat || document.querySelector('#shelf[open]')) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    pause()
    return
  }
  if (
    e.code === 'Enter' &&
    !(document.activeElement instanceof HTMLButtonElement) &&
    !btn('play').disabled &&
    (!started || r.done)
  ) {
    e.preventDefault()
    if (r.done) start()
    else start(true)
    return
  }
  if (paused) {
    if (e.key === 'Tab') {
      e.preventDefault()
      const controls = Array.from(get('break').querySelectorAll<HTMLButtonElement>('button:not([hidden])'))
      const i = controls.indexOf(document.activeElement as HTMLButtonElement)
      controls[(i + (e.shiftKey ? -1 : 1) + controls.length) % controls.length].focus()
    }
    return
  }
  if (r.waiting && ['1', '2', '3'].includes(e.key)) {
    select(Number(e.key) - 1)
    return
  }
  if (r.waiting && e.code === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) {
    btn('accept').click()
    return
  }
  if (!playing()) return
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
    e.preventDefault()
    if (embedded) audio?.resume()
    keys.add(e.code)
    direction()
    r.touches++
  }
})
window.addEventListener('keyup', (e) => {
  if (keys.delete(e.code)) {
    if (!keys.size) treino.soltar(r.input)
    direction()
  }
})
window.addEventListener('blur', () => {
  treino.interromper()
  release()
})
document.addEventListener('visibilitychange', () => {
  if (!atelier && document.hidden && !paused) pause()
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  if (!paused) pause()
})
function advance(dt: number) {
  const before = r.t, previousS = r.s, wasBoosting = r.boosting,
    score = r.score
  r.tick(dt)
  if (!wasBoosting && r.boosting) audio?.turbo()
  if (r.score > score) {
    audio?.coin(r.streak)
    flash = r.age + 0.14
  }
  if (previousS < gateS && r.s >= gateS) {
    audio?.chime(4)
    if (!muted && !matchMedia('(prefers-reduced-motion:reduce)').matches) navigator.vibrate?.(12)
  }
  if (before < 14 && r.t >= 14) {
    release()
    audio?.launch()
  }
  if (before < 16 && r.waiting) {
    release()
    until = 0
  }
  if (before < landingTime && r.t >= landingTime) {
    audio?.hit(true)
    announce('Pouso perfeito!', 1)
  }
  if (before < 30 && r.done) {
    release()
    audio?.end()
    if (!classica) registrarConquista(r.pick, r.score, r.best)
    const item = choices[r.pick]
    get('skin').textContent = classica ? item.name : conjuntos[r.pick].nome
    get('trophy').style.setProperty('--index', String(r.pick))
    get('impact').textContent = item.message
    get('result').textContent = r.score + ' de 30 coroas  ·  Melhor série de ' + r.best
  }
}
function step(dt: number) {
  r.edge = treino.inclinar(dt, r.input, r.edge)
  const sinal = treino.passo(dt, r.s, r.input, dragged || keys.size === 1)
  if (sinal >= 0) audio?.learn(sinal)
  clock.advance(dt * treino.taxa, advance)
}
async function main() {
  if (atelier) return studio(canvas)
  get('sound').classList.toggle('muted', muted)
  btn('sound').setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar')
  sync()
  const render = await world(canvas)
  const play = btn('play')
  play.disabled = false
  if (embedded) {
    start(true)
    canvas.tabIndex = -1
    canvas.focus({ preventScroll: true })
  }
  play.innerHTML = 'Jogar <b>➜</b>'
  let last = performance.now()
  let lastDraw = -Infinity,
    dirty = true
  const shelf = get('shelf') as HTMLDialogElement
  shelf.onclose = () => { dirty = true }
  btn('pieces').onclick = () => {
    if (r.done) shelf.showModal()
  }
  btn('look').addEventListener('click', () => {
    dirty = true
  })
  window.addEventListener('resize', () => {
    dirty = true
  })
  canvas.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  function frame(now: number) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1))
    last = now
    const active = started && !paused && !r.done && !frozen
    if (active) {
      wall.advance(dt, step)
      if (!r.done) audio?.update(r, treino.taxa)
      sync()
    } else if (!started) r.age += dt
    const idle = paused || r.done || document.hidden || (treino.taxa === 0 && Math.abs(r.edge - r.input) < .002)
    if (dirty || (active && !idle) || (shelf.open && now - lastDraw >= 32) || (!idle && !frozen && now - lastDraw > 65)) {
      render(r, active ? dt * treino.taxa : 0)
      lastDraw = now
      dirty = false
    }
    requestAnimationFrame(frame)
  }
  if (import.meta.env.DEV)
    Object.assign(window, {
      neve: {
        state: () => ({
          t: r.t,
          s: r.s,
          pick: r.pick,
          paused,
          score: r.score,
          turbo: r.turbo,
          charge: r.charge,
          boosting: r.boosting,
          x: r.offset,
          energy: r.energy,
          etapa: treino.etapa,
          taxa: treino.taxa,
        }),
        freeze: (v: boolean) => {
          frozen = v
          dirty = true
        },
        skip: (n: number) => {
          if (paused || !started) return
          for (let i = 0; i < Math.round(n * 120); i++) step(1 / 120)
          sync()
          dirty = true
        },
      },
    })
  requestAnimationFrame(frame)
}
main().catch((err) => {
  console.error(err)

  btn('play').textContent = 'Erro ao abrir · Recarregar'
  btn('play').disabled = false
  btn('play').onclick = () => location.reload()
})
