/**
 * Só em desenvolvimento: mede a fluidez das transições do orbe quadro a quadro.
 * No console: __amostrar(2500) → grava; depois JSON.stringify(__amostras).
 * Cada amostra: [ms, duração do quadro, [[centroX, centroY, largura, opacidadeEfetiva, visivel], ...]]
 */
declare global {
  interface Window { __tarefas: number[][]; __amostras: unknown[]; __amostrar: (ms?: number) => void; __prepararInicio: () => void; __contarOrbes: () => number; __criarCanvas: () => void; __contexto: () => void }
}

function medirOrbe(e: Element) {
  const r = e.getBoundingClientRect()
  let opacidade = 1
  let visivel = true
  for (let n: Element | null = e; n; n = n.parentElement) {
    const cs = getComputedStyle(n)
    opacidade *= parseFloat(cs.opacity)
    if (cs.visibility === 'hidden') visivel = false
  }
  return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2), Math.round(r.width), +opacidade.toFixed(3), visivel]
}

window.__amostras = []
window.__amostrar = (ms = 2500) => {
  window.__amostras = []
  window.__tarefas = []
  const t0 = performance.now()
  // tarefas que bloquearam a tela por mais de 50 ms (independe da taxa de quadros)
  const po = new PerformanceObserver((l) => {
    for (const e of l.getEntries()) window.__tarefas.push([Math.round(e.startTime - t0), Math.round(e.duration)])
  })
  po.observe({ type: 'longtask', buffered: false })
  setTimeout(() => po.disconnect(), ms + 500)
  let antes = t0
  const quadro = (agora: number) => {
    const orbes = [...document.querySelectorAll('[data-orbe-principal]')].map(medirOrbe)
    window.__amostras.push([Math.round(agora - t0), Math.round(agora - antes), orbes])
    antes = agora
    if (agora - t0 < ms) requestAnimationFrame(quadro)
  }
  requestAnimationFrame(quadro)
}
/** Limpa o progresso, marca a vinheta como vista e recarrega na tela de escolha. */
window.__prepararInicio = () => {
  localStorage.clear()
  localStorage.setItem('tv-anchieta:vinheta-vista', '1')
  location.assign('/' + location.search)
}
window.__contarOrbes = () => document.querySelectorAll('[data-orbe-principal]').length
window.__criarCanvas = () => { void import('../components/orbe/Orbe').then((m) => m.__criarCanvasProntoParaTeste()) }
window.__contexto = () => { document.createElement('canvas').getContext('webgl') }
void import('../voz/audio').then((m) => { (window as unknown as { __audio: unknown }).__audio = m.audio })
export {}
