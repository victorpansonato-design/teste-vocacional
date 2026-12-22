/**
 * O fim das perguntas: as fotos escolhidas saem da tira do topo e crescem até virar o mural de fundo do
 * cadastro e da entrada do resultado. São as mesmas imagens, no mesmo movimento.
 */
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { animate, useReducedMotion } from 'motion/react'

const GIRO = -5 // graus, igual ao CSS
const CELULAS = 18

export function Mural({ fotos }: { fotos: { foto: string; vaga: number }[] }) {
  const raiz = useRef<HTMLDivElement>(null)
  const reduzir = useReducedMotion()
  const celulas = Array.from({ length: CELULAS }, (_, k) => fotos[k % fotos.length])

  // em tela larga, mais colunas: as fotos continuam quase quadradas
  const colunas = window.innerWidth > window.innerHeight ? 6 : 3

  useLayoutEffect(() => {
    if (reduzir) return
    const rad = (-GIRO * Math.PI) / 180
    const anims = [...raiz.current!.querySelectorAll<HTMLElement>('img')].map((el, k) => {
      const vaga = document.querySelector(`[data-vaga="${celulas[k].vaga}"]`)?.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const dx = vaga ? vaga.left + vaga.width / 2 - (r.left + r.width / 2) : 0
      const dy = vaga ? vaga.top + vaga.height / 2 - (r.top + r.height / 2) : 0
      // o mural é girado: o deslocamento precisa ir para o sistema de coordenadas dele
      const x = dx * Math.cos(rad) - dy * Math.sin(rad)
      const y = dx * Math.sin(rad) + dy * Math.cos(rad)
      return animate(el, { x: [x, 0], y: [y, 0], scale: [vaga ? vaga.width / r.width : 0.2, 1], opacity: [k < fotos.length && vaga ? 1 : 0, 1] }, { type: 'spring', bounce: 0.1, duration: 1.1, delay: k * 0.035 })
    })
    return () => anims.forEach((a) => a.stop())
    // só na montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="uni-mural" ref={raiz} aria-hidden="true">
      <div style={{ '--colunas': colunas } as CSSProperties}>{celulas.map((c, k) => <img key={k} src={c.foto} alt="" draggable={false} />)}</div>
    </div>
  )
}
