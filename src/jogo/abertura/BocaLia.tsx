/**
 * Boca e piscadas da Lia sobre o close, em código.
 *
 * A arte do close fica intacta; por cima, só a região da boca (e dos olhos) de cada forma desenhada
 * a partir do próprio close, com borda esfumada. A cada quadro de tela as formas recebem um peso
 * (visemas.ts) e são misturadas como uma combinação convexa exata: a camada i entra com opacidade
 * w_i / (w_base + w_1 + … + w_i). Assim "a"→"o" passa por um meio-termo, sem troca seca.
 * Nada de React por quadro: as opacidades são escritas direto no estilo.
 */
import { useEffect, useRef } from 'react'
import { FORMAS, pesosEm, pesosVazios, suavizar, type Forma, type Quadro } from './visemas'

export type Regiao = { x: number; y: number; w: number; h: number }
export type ArteBoca = {
  /** Tamanho da arte do close (px), para converter as regiões em %. */
  base: { w: number; h: number }
  boca: Regiao
  olhos: Regiao
  /** Recortes já posicionados nas regiões acima. */
  formas: Record<Forma, string>
  piscar: { meio: string; fechado: string }
}

/** O diretor da cena escreve aqui; o componente lê a cada quadro. */
export type ControleBoca = { quadros: Quadro[]; ms: number; ativo: boolean }

const pct = (r: Regiao, b: { w: number; h: number }) => ({
  left: `${(r.x / b.w) * 100}%`, top: `${(r.y / b.h) * 100}%`, width: `${(r.w / b.w) * 100}%`, height: `${(r.h / b.h) * 100}%`,
})

export function BocaLia({ arte, controle, piscar = true, falar = true }: { arte: ArteBoca; controle: React.RefObject<ControleBoca>; piscar?: boolean; falar?: boolean }) {
  const camadas = useRef<Partial<Record<Forma, HTMLImageElement | null>>>({})
  const olhoMeio = useRef<HTMLImageElement>(null)
  const olhoFechado = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const atual = pesosVazios()
    let anterior = performance.now()
    let raf = 0
    // piscadas: intervalos naturais (2,2–5,5 s), às vezes dupla
    let proximaPiscada = anterior + 1400 + Math.random() * 1600
    let piscadaInicio = -1
    let dupla = false

    const quadro = (agora: number) => {
      const dt = Math.min(0.1, (agora - anterior) / 1000)
      anterior = agora
      const c = controle.current
      const alvo = c && c.ativo ? pesosEm(c.quadros, c.ms) : pesosVazios()
      suavizar(atual, alvo, dt)
      let soma = Math.max(0, 1 - FORMAS.reduce((s, f) => s + atual[f], 0)) // peso da base
      for (const f of FORMAS) {
        soma += atual[f]
        const el = camadas.current[f]
        if (el) el.style.opacity = soma > 0.0001 ? (atual[f] / soma).toFixed(3) : '0'
      }

      if (piscar) {
        if (piscadaInicio < 0 && agora >= proximaPiscada) { piscadaInicio = agora; dupla = Math.random() < 0.18 }
        let meio = 0
        let fechado = 0
        if (piscadaInicio >= 0) {
          const t = agora - piscadaInicio
          // meio (45 ms) → fechado (75 ms) → meio (55 ms) → aberto
          if (t < 45) meio = 1
          else if (t < 120) fechado = 1
          else if (t < 175) meio = 1
          else if (dupla && t < 260) meio = 0
          else if (dupla && t < 420) { const u = t - 260; if (u < 40) meio = 1; else if (u < 105) fechado = 1; else meio = 1 }
          else { piscadaInicio = -1; proximaPiscada = agora + 2200 + Math.random() * 3300 }
        }
        if (olhoMeio.current) olhoMeio.current.style.opacity = String(meio)
        if (olhoFechado.current) olhoFechado.current.style.opacity = String(fechado)
      }
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [controle, piscar])

  const boca = pct(arte.boca, arte.base)
  const olhos = pct(arte.olhos, arte.base)
  return (
    <div className="hq-boca" aria-hidden="true">
      {falar && FORMAS.map((f) => (
        <img key={f} ref={(el) => { camadas.current[f] = el }} src={arte.formas[f]} alt="" draggable={false} className="hq-boca-forma" style={{ ...boca, opacity: 0 }} />
      ))}
      <img ref={olhoMeio} src={arte.piscar.meio} alt="" draggable={false} className="hq-boca-olhos" style={{ ...olhos, opacity: 0 }} />
      <img ref={olhoFechado} src={arte.piscar.fechado} alt="" draggable={false} className="hq-boca-olhos" style={{ ...olhos, opacity: 0 }} />
    </div>
  )
}
