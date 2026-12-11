/**
 * Mãozinha fantasma: mostra o gesto de cada sala uma vez, sem texto (arrastar, deslizar, circular,
 * girar, segurar), como nos jogos de celular. Repete com uma pausa até a pessoa tocar na área do
 * gesto; no primeiro toque some de vez. O trajeto sai dos elementos reais da tela (posições medidas
 * na hora), então acompanha qualquer tamanho de celular. Com "reduzir movimento", não aparece.
 */
import { useEffect, useRef, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import './mao-fantasma.css'

/** Ponto do trajeto em coordenadas da tela. `apertado`: o dedo encosta (a mão afunda e marca o toque). */
export type PontoMao = { x: number; y: number; apertado?: boolean; ms?: number }

const centro = (el: Element | null | undefined, fx = 0.5, fy = 0.5): { x: number; y: number } | null => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return r.width ? { x: r.left + r.width * fx, y: r.top + r.height * fy } : null
}

/** Gestos prontos, medidos a partir da área do gesto (`raiz`). */
export const GESTOS = {
  /** Encosta em `de`, arrasta até `para` e solta. */
  arrastar: (de: Element | null, para: Element | null): PontoMao[] | null => {
    const a = centro(de), b = centro(para)
    return a && b ? [{ ...a, ms: 300 }, { ...a, apertado: true, ms: 260 }, { ...b, apertado: true, ms: 900 }, { ...b, ms: 380 }] : null
  },
  /** Desliza para a esquerda na área (passar slide) e, se houver, toca em `depois`. */
  deslizar: (area: Element | null, depois?: Element | null): PontoMao[] | null => {
    const a = centro(area, 0.78), b = centro(area, 0.24), c = centro(depois)
    if (!a || !b) return null
    return [{ ...a, ms: 300 }, { ...a, apertado: true, ms: 200 }, { ...b, apertado: true, ms: 560 }, { ...b, ms: 450 }, ...(c ? [{ ...c, ms: 650 }, { ...c, apertado: true, ms: 220 }, { ...c, ms: 300 }] : [])]
  },
  /** Toca em cada elemento, em ordem. */
  tocar: (...els: (Element | null)[]): PontoMao[] | null => {
    const ps = els.map((e) => centro(e))
    if (ps.some((p) => !p)) return null
    return ps.flatMap((p, k) => [{ ...p!, ms: k ? 650 : 300 }, { ...p!, apertado: true, ms: 220 }, { ...p!, ms: 320 }])
  },
  /** Desenha um círculo em volta do elemento. */
  circular: (el: Element | null): PontoMao[] | null => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, rx = r.width * 0.62, ry = r.height * 0.6
    const volta = Array.from({ length: 13 }, (_, k) => {
      const a = -Math.PI / 2 + (k / 12) * Math.PI * 2.1
      return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, apertado: true, ms: 95 }
    })
    return [{ ...volta[0], apertado: false, ms: 300 }, { ...volta[0], ms: 200 }, ...volta, { ...volta.at(-1)!, apertado: false, ms: 380 }]
  },
  /** Gira em volta do centro do elemento (um arco de ~110°). */
  girar: (el: Element | null): PontoMao[] | null => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, raio = Math.min(r.width, r.height) * 0.36
    const arco = Array.from({ length: 9 }, (_, k) => {
      const a = (-160 + k * 14) * (Math.PI / 180)
      return { x: cx + Math.cos(a) * raio, y: cy + Math.sin(a) * raio, apertado: true, ms: 110 }
    })
    return [{ ...arco[0], apertado: false, ms: 300 }, { ...arco[0], ms: 220 }, ...arco, { ...arco.at(-1)!, apertado: false, ms: 380 }]
  },
  /** Aperta e segura. */
  segurar: (el: Element | null): PontoMao[] | null => {
    const a = centro(el)
    return a ? [{ ...a, ms: 300 }, { ...a, apertado: true, ms: 220 }, { ...a, apertado: true, ms: 1250 }, { ...a, ms: 380 }] : null
  },
}

export function MaoFantasma({ raiz, trajeto, levar, atraso = 900, pausa = 2200 }: {
  /** Área do gesto: tocar nela encerra a demonstração. */
  raiz: RefObject<HTMLElement | null>
  /** Mede o trajeto na hora (null: ainda não dá para medir; a mão não aparece). */
  trajeto: (raiz: HTMLElement) => PontoMao[] | null
  /** O que o dedo carrega enquanto aperta (no arrastar): uma cópia translúcida acompanha a mão. */
  levar?: (raiz: HTMLElement) => Element | null
  atraso?: number
  /** Intervalo entre as repetições. */
  pausa?: number
}) {
  const mao = useRef<HTMLDivElement>(null)
  const marca = useRef<HTMLSpanElement>(null)
  const copia = useRef<HTMLDivElement>(null)
  const pegar = useRef(levar)
  pegar.current = levar
  // a função chega nova a cada render do pai (o balão digitando): por referência, sem reiniciar
  const medir = useRef(trajeto)
  medir.current = trajeto

  useEffect(() => {
    const area = raiz.current
    if (!area || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const anims: Animation[] = []
    let encerrado = false
    const parar = () => {
      encerrado = true
      for (const a of anims) a.cancel()
      for (const el of [mao.current, marca.current, copia.current]) if (el) el.dataset.fim = ''
    }
    area.addEventListener('pointerdown', parar, { capture: true })
    const t = window.setTimeout(() => {
      if (encerrado || !mao.current || !marca.current) return
      const pts = medir.current(area)
      if (!pts?.length) return
      const total = pts.reduce((s, p) => s + (p.ms ?? 300), 0) + 260 + pausa
      let t0 = 0
      const quadros: Keyframe[] = []
      const toques: Keyframe[] = []
      const pos = (p: PontoMao) => `translate(${p.x}px, ${p.y}px)`
      quadros.push({ offset: 0, transform: `${pos(pts[0])} scale(1)`, opacity: 0 })
      toques.push({ offset: 0, transform: `${pos(pts[0])} scale(0.4)`, opacity: 0 })
      for (const p of pts) {
        t0 += p.ms ?? 300
        const offset = Math.min(1, t0 / total)
        quadros.push({ offset, transform: `${pos(p)} scale(${p.apertado ? 0.86 : 1})`, opacity: 1 })
        toques.push({ offset, transform: `${pos(p)} scale(${p.apertado ? 1 : 0.4})`, opacity: p.apertado ? 0.9 : 0 })
      }
      const fim = pts.at(-1)!
      const sumiu = Math.min(1, (t0 + 260) / total)
      quadros.push({ offset: sumiu, transform: `${pos(fim)} scale(1)`, opacity: 0 }, { offset: 1, transform: `${pos(fim)} scale(1)`, opacity: 0 })
      toques.push({ offset: sumiu, transform: `${pos(fim)} scale(0.4)`, opacity: 0 }, { offset: 1, transform: `${pos(fim)} scale(0.4)`, opacity: 0 })
      const op: KeyframeAnimationOptions = { duration: total, iterations: Infinity, easing: 'ease-in-out' }
      anims.push(mao.current.animate(quadros, op), marca.current.animate(toques, op))
      // a cópia do objeto vai junto com o dedo enquanto ele aperta
      const obj = pegar.current?.(area)
      const caixa = copia.current
      if (obj && caixa) {
        const r = obj.getBoundingClientRect()
        const clone = obj.cloneNode(true) as HTMLElement
        clone.removeAttribute('data-id')
        clone.style.cssText = `width:${r.width}px;height:${r.height}px;margin:0;translate:none;animation:none`
        caixa.replaceChildren(clone)
        caixa.style.width = `${r.width}px`
        caixa.style.height = `${r.height}px`
        caixa.style.marginLeft = `${-r.width / 2}px`
        caixa.style.marginTop = `${-r.height / 2}px`
        const objetos: Keyframe[] = []
        let t1 = 0
        objetos.push({ offset: 0, transform: `${pos(pts[0])} scale(1)`, opacity: 0 })
        for (const p of pts) {
          t1 += p.ms ?? 300
          objetos.push({ offset: Math.min(1, t1 / total), transform: `${pos(p)} scale(${p.apertado ? 0.62 : 1})`, opacity: p.apertado ? 0.8 : 0 })
        }
        objetos.push({ offset: 1, transform: `${pos(fim)} scale(1)`, opacity: 0 })
        anims.push(caixa.animate(objetos, op))
      }
    }, atraso)
    return () => {
      window.clearTimeout(t)
      area.removeEventListener('pointerdown', parar, { capture: true })
      for (const a of anims) a.cancel()
    }
  }, [raiz, atraso, pausa])

  return createPortal(
    <>
      <div ref={copia} className="mf-copia" aria-hidden="true" />
      <span ref={marca} className="mf-toque" aria-hidden="true" />
      <div ref={mao} className="mf-mao" aria-hidden="true">
        <svg viewBox="0 0 40 48" width="40" height="48">
          {/* mão apontando: a ponta do indicador fica no canto de cima, no ponto do gesto */}
          <path d="M13 3.5c2.2 0 3.8 1.7 3.8 3.9v13.2l1.4-.3c.3-1.7 1.8-2.9 3.6-2.9 1.6 0 3 1 3.5 2.4.6-.4 1.4-.7 2.2-.7 1.7 0 3.1 1.1 3.6 2.6.5-.2 1-.3 1.5-.3 2.1 0 3.8 1.7 3.8 3.8v9.3c0 6.8-5 12.3-11.6 12.3h-3.4c-3.6 0-6.9-1.7-9-4.6L4 30.6c-1.2-1.7-.9-4 .7-5.3 1.6-1.2 3.9-1 5.2.5l-.7-1.1V7.4c0-2.2 1.6-3.9 3.8-3.9Z" fill="#fff" stroke="#07162f" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      </div>
    </>,
    document.body,
  )
}
