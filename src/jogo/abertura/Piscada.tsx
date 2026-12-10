/**
 * Piscada natural sobre o close do personagem.
 *
 * A arte do close fica intacta; por cima, só a região dos olhos de duas variações desenhadas a
 * partir do próprio close (meio fechado e fechado), com a borda esfumada. Intervalos de 2,2 a 5,5 s,
 * às vezes uma piscada dupla. As opacidades são escritas direto no estilo (nada de React por quadro).
 */
import { useEffect, useRef } from 'react'

export type ArtePiscada = {
  /** Tamanho do close (px), para converter a região em %. */
  base: { w: number; h: number }
  regiao: { x: number; y: number; w: number; h: number }
  src: { meio: string; fechado: string }
}

export function Piscada({ arte }: { arte: ArtePiscada }) {
  const meio = useRef<HTMLImageElement>(null)
  const fechado = useRef<HTMLImageElement>(null)

  useEffect(() => {
    let raf = 0
    let proxima = performance.now() + 1400 + Math.random() * 1600
    let inicio = -1
    let dupla = false
    const quadro = (agora: number) => {
      if (inicio < 0 && agora >= proxima) { inicio = agora; dupla = Math.random() < 0.18 }
      let m = 0
      let f = 0
      if (inicio >= 0) {
        const t = agora - inicio
        // meio (45 ms) → fechado (75 ms) → meio (55 ms) → aberto; a dupla repete mais curta
        if (t < 45) m = 1
        else if (t < 120) f = 1
        else if (t < 175) m = 1
        else if (dupla && t < 260) m = 0
        else if (dupla && t < 420) { const u = t - 260; if (u < 40) m = 1; else if (u < 105) f = 1; else m = 1 }
        else { inicio = -1; proxima = agora + 2200 + Math.random() * 3300 }
      }
      if (meio.current) meio.current.style.opacity = String(m)
      if (fechado.current) fechado.current.style.opacity = String(f)
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [])

  const { regiao: r, base: b } = arte
  const pos = { left: `${(r.x / b.w) * 100}%`, top: `${(r.y / b.h) * 100}%`, width: `${(r.w / b.w) * 100}%`, height: `${(r.h / b.h) * 100}%`, opacity: 0 }
  return (
    <div className="hq-piscada" aria-hidden="true">
      <img ref={meio} src={arte.src.meio} alt="" draggable={false} style={pos} />
      <img ref={fechado} src={arte.src.fechado} alt="" draggable={false} style={pos} />
    </div>
  )
}
