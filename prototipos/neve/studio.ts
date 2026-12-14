import { kits } from './arsenal.ts'
import './studio.css'
import * as T from 'three'
import { athlete } from './lia.ts'
import { inkPass } from './contorno.ts'
import { choices, Run, sin, cos } from './run.ts'

// Optional art review. This reuses the live rig, materials and poses without starting a run.
export async function studio(canvas: HTMLCanvasElement) {
  const main = document.querySelector('main')!
  main.innerHTML = ''
  document.body.style.removeProperty('background')
  document.body.classList.add('studio')
  const r = new Run(),
    lia = await athlete()
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 20)
  const key = new T.DirectionalLight('#ffe5cd', 2.35),
    rim = new T.DirectionalLight('#ffe7d0', 2.6)
  key.position.set(-6, 8, 2)
  rim.position.set(2, 4, -6)
  const ink = inkPass(renderer, lia.root, [key, rim, new T.HemisphereLight('#fffaf3', '#d5ccff', 2.12)])
  function size() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2300000 / (innerWidth * innerHeight))))
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  }
  size()
  window.addEventListener('resize', size)
  const outfits = ['Original', ...kits.map((c) => c.nome)]
  main.innerHTML = `<header>ALTITUDE <b>/</b> LIA <a href="${location.pathname}">Jogar ↗</a></header>
    <div class="mouth"><span>Arraste para girar</span>
    <div id="turn">${['Descida', 'Curva', 'Salto', 'Pouso', 'Final'].map((c) => '<button>' + c + '</button>').join('')}</div>
    <div id="rack">${outfits.map((c, i) => `<button title="${c}" aria-label="${c}" style="--index:${i - 1};--hue:${choices[i - 1]?.color ?? '#ffbc08'}">${i ? '<i class="patch"></i>' : '<svg viewBox="0 0 48 48"><path d="M3 10 L15 19 24 5 33 19 45 10 39 37 8 37 Z" fill="#18285d"/></svg>'}</button>`).join('')}</div>
    <strong>Original</strong></div>`
  const rack = Array.from(main.querySelectorAll<HTMLButtonElement>('#rack button'))
  const poses = Array.from(main.querySelectorAll<HTMLButtonElement>('#turn button'))
  let angle = 0,
    drag = -1,
    anchor = 0,
    mode = 2
  rack.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        r.pick = i - 1
        main.querySelector('strong')!.textContent = outfits[i]
        rack.forEach((b, k) => b.setAttribute('aria-pressed', String(i === k)))
      }),
  )
  poses.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        mode = i
        r.t = [3, 8.2, 16, 19.52, 30][i]
        r.steer = i === 1 ? -0.96 : 0
        r.impulse = i === 3 ? 1 : 0
        angle = [0.32, 0.23, 0, 0.18, 0][i]
        poses.forEach((b, k) => b.setAttribute('aria-pressed', String(i === k)))
      }),
  )
  rack[0].click()
  poses[2].click()
  canvas.onpointerdown = (e) => {
    anchor = angle + (e.clientX * 6) / innerWidth
    drag = e.pointerId
    canvas.setPointerCapture(drag)
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId === drag) angle = anchor - (e.clientX * 6) / innerWidth
  }
  canvas.onlostpointercapture = () => {
    drag = -1
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') angle += e.code === 'ArrowLeft' ? -0.15 : 0.15
  })
  const center = new T.Vector3()
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  function draw(now: number) {
    r.age = still.matches ? 1 : now / 1000
    const d = Math.max(4.65, 3.34 / camera.aspect)
    center.set(r.x, r.y + (mode === 2 ? 0.68 : 0.72), -r.s + 0.04)
    camera.position.set(sin(angle) * d, mode === 2 ? 0.27 : 0.95, cos(angle) * d).add(center)
    camera.lookAt(center)
    camera.projectionMatrix.elements[9] = -0.105
    lia.pose(r, false, camera, true)
    renderer.clear()
    ink(camera, r, true)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}
