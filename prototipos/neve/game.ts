import { studio } from './studio.ts'
import { classica, variantes } from './conjuntos.ts'
import { gateS } from './ambiente.ts'
import { criarGuia } from './guia.ts'
import { Treino } from './treino.ts'
import { registrarConquista } from './colecao.ts'
import { world } from './world.ts'
import { PhysicsClock, choices, gems, landingTime, finish, turboRule } from './run.ts'
import { hud, foto } from './hud.ts'
import { Travessia, pistas } from './travessia.ts'
import { decisoes, lerInteresses } from './interesses.ts'
import { abrirResultado } from './resultado.ts'
import './travessia.css'
import { synth } from './sound.ts'
import './style.css'
import './escolhas.css'
import { Direcao } from './direcao.ts'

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
const direcao = new Direcao()
const acceptLabel = get('accept').querySelector('span')!
let viagem = new Travessia()
let serieLocal = 0, melhorLocal = 0
let r = viagem.atual,
  paused = false,
  started = false,
  muted = frameHost?.dataset.mudo === 'true',
  selected = -1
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
function release() {
  direcao.limpar()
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
  serieLocal = melhorLocal = 0
  viagem = new Travessia()
  r = viagem.atual
  get('stage').textContent = '1/3'
  get('portrait').dataset.pista = '0'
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
    get('trecho').textContent = 'Pista ' + (r.chapter + 1)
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
  const destino = get('destino')
  const chegada = r.chapter > 0 && r.s < 23
  const partida = r.chapter + 1 < pistas.length && r.passagem && r.s > finish - 64
  destino.hidden = paused || !(chegada || partida)
  if (!destino.hidden) {
    const pista = r.chapter + Number(partida)
    const nome = destino.querySelector('strong')!
    if (nome.textContent !== pistas[pista].nome) {
      get('etapa').textContent = 'PISTA 0' + (pista + 1) + ' / 03'
      nome.textContent = pistas[pista].nome
      destino.dataset.pista = String(pista)
    }
    destino.style.opacity = String(Math.min(1, (partida ? r.s - finish + 64 : 23 - r.s) / 12))
  }
  get('call').classList.toggle('reward', r.flying)
  get('pad').classList.toggle('assisted', r.assist > 0.5)
  get('hudbar').hidden = r.done || paused
  get('hudbar').classList.toggle('lobby', !started || waiting)
  get('portrait').style.setProperty('--skin', choices[r.change > .47 ? r.pick : r.heranca]?.color ?? '#ffca0a')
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
  get('hint').hidden = r.chapter > 0 || treino.ativo || r.t > 3.45 || r.t < 0.8 || r.touches > 0
  turbo.hidden = treino.esperando || (!get('hint').hidden && !r.boosting)
  const filled = r.boosting ? Math.ceil(r.turboTime / turboRule.seconds * cells.length) : Math.round(r.charge * cells.length)
  const status = r.boosting ? 'ATIVO' : filled + '/' + turboRule.chain
  if (progress.textContent !== status) {
    progress.textContent = status
    turbo.classList.toggle('active', r.boosting)
  }
  cells.forEach((cell, i) => cell.classList.toggle('lit', i < filled))
  const label = started && get('guia').hidden && destino.hidden && !waiting && !r.done && !paused && (!r.flying || r.t > 16.46)
    ? r.aviso || (r.age < until ? message : '') : ''
  if (get('call').textContent !== label) get('call').textContent = label
  const total = viagem.coroas
  if (total !== lastScore) {
    lastScore = total
    get('count').textContent = String(total)
  }
  if (get('streak').textContent !== r.streak + ' em série') get('streak').textContent = r.streak + ' em série'
  get('coins').classList.toggle('flash', flash > r.age)
  get('streak').hidden = r.streak < 2 || r.age > flash + 0.85 || r.flying || r.waiting
  get('esquerda').classList.toggle('ativa', r.input < 0)
  get('direita').classList.toggle('ativa', r.input > 0)

  bars.forEach((b, i) => b.classList.toggle('empty', i + 1 > Math.min(4, Math.floor(r.t / 7.5) + 1)))
}
// Keep the activity inside each tall crop, including landscape source photos.
const focos: Record<string, number> = {
  'd2-medir': 32, 'd8-manual': 93, 'd9-sala-de-aula': 68, 'd2-ligar': 60,
  'd9-empresa': 66, 'd9-laboratorio': 37, 'd6-cuidar': 31, 'montar-testar': 28,
  'd4-orcamento': 68, 'd2-grafico': 32, 'd9-estudio': 0, 'd7-antenas': 68,
  'd9-social': 33, 'd9-redacao': 43, 'd3-bonito': 100,
}
function mostrarPergunta() {
  selected = -1
  release()
  until = 0
  const d = decisoes[r.indice]
  get('mission').textContent = (r.indice + 1) + '/8  ·  ' + d.titulo
  get('invite').textContent = d.pergunta
  get('question').classList.toggle('no-chao', !r.flying)
  options.forEach((o, i) => {
    o.setAttribute('aria-pressed', 'false')
    const image = o.querySelector('img')!
    const nome = d.opcoes[i].foto
    image.style.objectPosition = (focos[nome] ?? 50) + '% 42%'
    image.src = foto(nome)
    o.querySelector('.caption')!.textContent = d.opcoes[i].texto
  })
  acceptLabel.textContent = 'Escolha uma foto'
  btn('accept').disabled = true
  get('question').hidden = false
  get('invite').focus({ preventScroll: true })
}
function select(i: number) {
  if (!r.waiting || paused) return
  selected = i
  options.forEach((o, j) => o.setAttribute('aria-pressed', String(i === j)))
  acceptLabel.textContent = 'Confirmar escolha'
  btn('accept').disabled = false
  audio?.chime(i)
}
// On touch screens the click can be retargeted when #ride disappears
// between press and release. A carve must never select a photo underneath.
let alvo: Element | null = null
document.addEventListener('pointerdown', e => {
  alvo = (e.target as Element).closest('button')
}, true)
get('question').addEventListener('click', e => {
  if (e.detail && alvo !== (e.target as Element).closest('button')) {
    e.preventDefault()
    e.stopPropagation()
  }
}, true)
options.forEach((o, i) => (o.onclick = () => select(i)))
btn('accept').onclick = () => {
  const indice = r.indice
  if (paused || !r.choose(selected)) return
  if (r.flying) {
    rewardFX.from(options[selected].querySelector('img')!, r.pick)
    audio?.reward(r.pick)
    announce(classica ? choices[r.pick].name : variantes[r.chapter][r.pick], 1.54)
  } else {
    audio?.learn(selected as 0 | 1 | 2)
    announce(decisoes[indice].opcoes[selected].texto + '  ✓', 1.25)
  }
  btn('accept').blur()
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
btn('perfil').onclick = () => { if (viagem.fim) abrirResultado(viagem.respostas) }
btn('again').onclick = () => start()
btn('restart').onclick = () => start(treino.ativo)
btn('skip').onclick = () => {
  if (paused && treino.ativo) {
    treino.dispensar()
    pause()
  }
}
btn('pause').onclick = btn('resume').onclick = pause
const playing = () => started && !paused && !r.done && !r.flying && !r.waiting
function pressionar(id: string, side: -1 | 1) {
  if (embedded) audio?.resume()
  direcao.pressionar(id, side)
  r.input = side
  r.touches++
}
function soltar(id: string, cancelado = false) {
  const eixo = direcao.eixo
  if (!direcao.soltar(id, cancelado)) return
  if (cancelado) treino.interromper()
  else if (!direcao.segurando) treino.soltar(eixo)
  r.input = direcao.eixo
}
for (const side of [-1, 1] as const) {
  const button = btn(side < 0 ? 'esquerda' : 'direita')
  button.oncontextmenu = e => e.preventDefault()
  button.onpointerdown = e => {
    if (!playing() || e.button !== 0) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    pressionar(String(e.pointerId), side)
  }
  button.onpointerup = e => soltar(String(e.pointerId))
  button.onlostpointercapture = button.onpointercancel = e => soltar(String(e.pointerId), true)
  button.onclick = e => {
    if (e.detail || !playing()) return
    pressionar('assistivo', side)
    soltar('assistivo')
  }
}
window.addEventListener('keydown', (e) => {
  if (atelier || e.repeat || document.querySelector('dialog[open]')) return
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
    pressionar(e.code, e.code === 'KeyA' || e.code === 'ArrowLeft' ? -1 : 1)
  }
})
window.addEventListener('keyup', e => soltar(e.code))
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
function chegada() {
  if (!classica) registrarConquista(r.pick, r.score, melhorLocal)
  serieLocal = melhorLocal = 0
  if (viagem.proximo()) {
    r = viagem.atual
    treino.dispensar()
    get('stage').textContent = (r.chapter + 1) + '/3'
    get('portrait').dataset.pista = String(r.chapter)
    audio?.passage(r.chapter)
    until = flash = 0
    return
  }
  release()
  audio?.end()
  audio?.celebrate()
  const perfil = lerInteresses(viagem.respostas)!
  get('skin').textContent = 'Travessia completa!'
  get('trophy').style.setProperty('--index', String(r.pick))
  get('impact').textContent = perfil.destaques.length === 1
    ? 'Você escolheu mais atividades de ' + perfil.destaques[0].nome.toLowerCase() + '.'
    : 'Seus interesses se cruzam em ' + perfil.destaques.length + ' caminhos.'
  get('result').textContent = viagem.coroas + ' de ' + gems.length * pistas.length + ' coroas  ·  Melhor série de ' + viagem.melhor
}
function advance(dt: number) {
  const eventos = r.eventos.length, esperando = r.waiting
  const before = r.t, previousS = r.s, wasBoosting = r.boosting,
    score = r.score
  r.tick(dt)
  if (eventos !== r.eventos.length) {
    const ev = r.eventos[eventos]
    audio?.obstacle(!ev.acertou)
    announce(ev.acertou ? (r.boost ? 'Impulso!' : 'Passou limpo!') : 'Siga as coroas', .75)
  }
  if (!wasBoosting && r.boosting) audio?.turbo()
  if (r.score > score) {
    serieLocal = Math.min(serieLocal + 1, r.streak)
    melhorLocal = Math.max(melhorLocal, serieLocal)
    audio?.coin(r.streak)
    flash = r.age + 0.14
  }
  if (!r.chapter && previousS < gateS && r.s >= gateS) {
    audio?.chime(4)
    if (!muted && !matchMedia('(prefers-reduced-motion:reduce)').matches) navigator.vibrate?.(12)
  }
  if (r.passagem && previousS < finish - 32 && r.s >= finish - 32)
    audio?.portal(r.chapter + 1)
  if (before < 14 && r.t >= 14) {
    release()
    audio?.launch(r.chapter)
  }
  if (!esperando && r.waiting) mostrarPergunta()
  if (before < landingTime && r.t >= landingTime) {
    audio?.hit(true)
    announce('Pouso perfeito!', 1)
  }
  if (before < 30 && r.done) chegada()
}
function step(dt: number) {
  direcao.passo(dt)
  r.input = direcao.eixo
  r.edge = treino.inclinar(dt, r.input, r.edge)
  const sinal = treino.passo(dt, r.s, r.input, direcao.segurando)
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
      if (!r.done) audio?.update(r, treino.taxa * r.ritmo)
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
          pista: r.chapter, input: r.input, forward: r.forward, pergunta: r.waiting ? r.indice : -1,
          respostas: viagem.respostas, total: viagem.coroas,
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
