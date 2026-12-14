/**
 * O app sempre do tamanho da área VISÍVEL da tela — também com o teclado aberto.
 *
 * Por quê: no iPhone o teclado não encolhe a página (o Safari só "empurra" a página para cima),
 * então um layout de 100% de altura fica metade escondido atrás do teclado e a página inteira
 * passa a rolar (a conversa vira uma tira). Aqui o app acompanha a `visualViewport`: altura =
 * o que sobra acima do teclado, e posição = onde o Safari deixou a área visível.
 * No Android (`interactive-widget=resizes-content`) a página já encolhe; o resultado é o mesmo.
 *
 * Também trava o que, num app de conversa, só atrapalha no celular:
 *  - a página "puxar" para baixo (menu do Safari, recarregar) — só rola o que tem rolagem;
 *  - zoom de pinça e de toque duplo (2 dedos no meio da conversa bagunçavam o layout).
 */
import { useSyncExternalStore } from 'react'

export type Viewport = {
  /** Altura visível (px). */
  altura: number
  largura: number
  /** Teclado na tela (a área visível encolheu bem mais do que a barra do navegador encolheria). */
  teclado: boolean
  /** Celular deitado (pouca altura): a conversa pede para girar. */
  deitado: boolean
}

let atual: Viewport = { altura: 800, largura: 400, teclado: false, deitado: false }
const ouvintes = new Set<() => void>()
// maior altura vista em cada orientação (sem teclado): base para saber se o teclado abriu
const maior = { retrato: 0, paisagem: 0 }

/**
 * Orientação do APARELHO. Não dá para usar largura × altura da página: com o teclado aberto numa
 * tela pequena a área visível fica mais larga que alta e pareceria "deitado".
 */
function paisagem() {
  const tipo = screen.orientation?.type
  if (tipo) return tipo.startsWith('landscape')
  const o = (window as unknown as { orientation?: number }).orientation // iOS antigo
  if (typeof o === 'number') return Math.abs(o) === 90
  return window.innerWidth > window.innerHeight
}

function medir() {
  const vv = window.visualViewport
  // com zoom (não deveria acontecer, mas acessibilidade do sistema pode forçar): não mexe no layout
  if (vv && vv.scale > 1.05) return
  const altura = Math.round(vv?.height ?? window.innerHeight)
  const largura = Math.round(vv?.width ?? window.innerWidth)
  const topo = Math.max(0, Math.round(vv?.offsetTop ?? 0))
  const deitadoAgora = paisagem()
  const chave = deitadoAgora ? 'paisagem' : 'retrato'
  const campo = document.activeElement
  const digitando = !!campo && (campo.tagName === 'INPUT' || campo.tagName === 'TEXTAREA')
  if (!digitando) maior[chave] = Math.max(maior[chave], altura)
  else maior[chave] = Math.max(maior[chave], Math.round(window.innerHeight * 0.6))
  const teclado = digitando && altura < maior[chave] - 120
  const toque = window.matchMedia('(pointer: coarse)').matches
  const deitado = toque && !teclado && deitadoAgora && window.innerHeight < 520

  const raiz = document.documentElement
  raiz.style.setProperty('--altura-visivel', `${altura}px`)
  raiz.style.setProperty('--topo-visivel', `${topo}px`)
  raiz.toggleAttribute('data-teclado', teclado)

  // o Safari às vezes deixa a página "empurrada" depois que o teclado fecha: volta para o lugar
  if (!teclado && (window.scrollY || document.documentElement.scrollTop)) window.scrollTo(0, 0)

  if (atual.altura !== altura || atual.largura !== largura || atual.teclado !== teclado || atual.deitado !== deitado) {
    atual = { altura, largura, teclado, deitado }
    ouvintes.forEach((f) => f())
  }
}

let quadro = 0
const agendar = () => {
  cancelAnimationFrame(quadro)
  quadro = requestAnimationFrame(medir)
}

/** Sobe rolando até achar algo que role de verdade nessa direção (senão o gesto é da página). */
function podeRolar(alvo: EventTarget | null, dy: number) {
  let el = alvo instanceof Element ? alvo : null
  while (el && el !== document.body) {
    const s = getComputedStyle(el)
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      // no topo puxando para baixo, ou no fim empurrando para cima: o elemento não rola (e não deixa a página rolar)
      if (dy > 0 && el.scrollTop <= 0) return false
      if (dy < 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1) return false
      return true
    }
    if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) return true
    el = el.parentElement
  }
  return false
}

let iniciado = false
export function iniciarViewport() {
  if (iniciado || typeof window === 'undefined') return
  iniciado = true
  medir()
  window.visualViewport?.addEventListener('resize', agendar)
  window.visualViewport?.addEventListener('scroll', agendar)
  window.addEventListener('resize', agendar)
  window.addEventListener('orientationchange', () => { maior.retrato = 0; maior.paisagem = 0; setTimeout(agendar, 300) })
  document.addEventListener('focusin', () => setTimeout(agendar, 60))
  document.addEventListener('focusout', () => setTimeout(agendar, 60))

  // zoom de pinça (Safari ignora user-scalable=no): bloqueia o gesto
  const bloquear = (e: Event) => e.preventDefault()
  document.addEventListener('gesturestart', bloquear, { passive: false })
  document.addEventListener('gesturechange', bloquear, { passive: false })

  // a página em si nunca rola: só listas com rolagem. Dois dedos: nunca (seria zoom).
  let yAnterior = 0
  document.addEventListener('touchstart', (e) => { yAnterior = e.touches[0]?.clientY ?? 0 }, { passive: true })
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) { e.preventDefault(); return }
    const y = e.touches[0]?.clientY ?? 0
    const dy = y - yAnterior
    yAnterior = y
    if (dy !== 0 && e.cancelable && !podeRolar(e.target, dy)) e.preventDefault()
  }, { passive: false })
}

function assinar(f: () => void) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

export function useViewport() {
  return useSyncExternalStore(assinar, () => atual, () => atual)
}
