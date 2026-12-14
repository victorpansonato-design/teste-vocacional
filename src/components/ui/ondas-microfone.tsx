/**
 * Ondas do microfone: barrinhas que correm da direita para a esquerda acompanhando a voz
 * (padrão do ditado do ChatGPT/iMessage). Canvas a 60 fps, sem re-render do React.
 *
 * - Em silêncio: pontinhos baixos respirando (o microfone está aberto, mas ninguém fala).
 * - Falando: a barra mais nova cresce ao vivo; as antigas deslizam e somem na borda esquerda.
 * - `congelado`: terminou de falar (transcrevendo): as barras param e apagam devagar.
 */
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

type Props = {
  nivel: () => number
  congelado?: boolean
  className?: string
}

const LARGURA = 3 // px por barra
const VAO = 2.5
const PASSO_MS = 55 // uma barra nova a cada 55 ms: a fala "anda" num ritmo legível

export function OndasMicrofone({ nivel, congelado = false, className }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const nivelRef = useRef(nivel)
  nivelRef.current = nivel
  const congeladoRef = useRef(congelado)
  congeladoRef.current = congelado

  useEffect(() => {
    const c = tela.current!
    const g = c.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    let w = 0
    let h = 0
    const medir = () => {
      const r = c.getBoundingClientRect()
      w = r.width
      h = r.height
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(c)

    const barras: number[] = [] // alturas 0..1 (mais nova no fim)
    let atual = 0 // barra que está "crescendo" agora
    let suave = 0
    let desde = performance.now()
    let entrada = 0 // 0→1: as ondas nascem do centro quando o microfone liga
    let apagar = 1
    let raf = 0
    const cor = getComputedStyle(c).color

    const quadro = (agora: number) => {
      const bruto = congeladoRef.current ? 0 : Math.min(1, Math.max(0, nivelRef.current()))
      // ataque rápido, queda suave: a barra acompanha a sílaba sem tremer
      suave += (bruto - suave) * (bruto > suave ? 0.55 : 0.18)
      atual = Math.max(atual, suave)
      entrada = Math.min(1, entrada + 0.045)
      apagar = congeladoRef.current ? Math.max(0.28, apagar - 0.04) : Math.min(1, apagar + 0.08)

      const passou = agora - desde
      if (!congeladoRef.current && passou >= PASSO_MS) {
        barras.push(atual)
        atual = suave * 0.6
        desde = agora
        const cabem = Math.ceil(w / (LARGURA + VAO)) + 2
        if (barras.length > cabem) barras.splice(0, barras.length - cabem)
      }
      const deslize = congeladoRef.current ? 0 : Math.min(1, passou / PASSO_MS) * (LARGURA + VAO)

      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      g.fillStyle = cor
      const meio = h / 2
      const min = 3
      const max = h * 0.86
      const todas = congeladoRef.current ? barras : [...barras, atual]
      for (let i = todas.length - 1, x = w - LARGURA - deslize + (LARGURA + VAO); i >= 0; i--, x -= LARGURA + VAO) {
        if (x < -LARGURA) break
        // curva perceptual: fala baixa ainda aparece; fala alta não estoura
        const v = Math.pow(todas[i], 0.75)
        // respiração dos pontinhos em silêncio
        const respira = 0.5 + 0.5 * Math.sin(agora / 420 + i * 0.5)
        let alt = min + v * (max - min) + (v < 0.04 ? respira * 1.2 : 0)
        // nascimento: cresce do centro para as bordas
        const distCentro = Math.abs(x + LARGURA / 2 - w / 2) / (w / 2)
        alt *= Math.min(1, Math.max(0, entrada * 1.6 - distCentro * 0.6))
        // some na borda esquerda
        const borda = Math.min(1, x / 36)
        g.globalAlpha = Math.max(0, borda) * apagar * (0.55 + 0.45 * Math.min(1, v * 3))
        const y = meio - alt / 2
        if (g.roundRect) { g.beginPath(); g.roundRect(x, y, LARGURA, Math.max(alt, 0.01), LARGURA / 2); g.fill() }
        else g.fillRect(x, y, LARGURA, alt) // Safari < 16
      }
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  return <canvas ref={tela} aria-hidden className={cn('block h-full w-full text-tinta', className)} />
}
