import { useLayoutEffect, useRef } from 'react'

export const DURACAO_COBERTURA_PIXEL = 520
const DURACAO_REVELACAO = 460
const RESPIRO = 55
const TAMANHO_PIXEL = 17

const sombras = ['#070707', '#121212', '#1d1d1d', '#2a2a2a', '#373737']

function ruido(coluna: number, linha: number, semente: number) {
  const v = Math.sin(coluna * 127.1 + linha * 311.7 + semente) * 43758.5453
  return v - Math.floor(v)
}

function criarGrade(colunas: number, linhas: number) {
  const alcance = Math.max(1, colunas + linhas - 2)
  return Array.from({ length: colunas * linhas }, (_, i) => {
    const x = i % colunas
    const y = Math.floor(i / colunas)
    const distancia = colunas - 1 - x + linhas - 1 - y
    const desvio = (ruido(x, y, 6) - 0.5) * 6
    const acento = ruido(x, y, 23)
    return {
      x,
      y,
      inicio: Math.max(0, Math.min(1, (distancia + desvio) / alcance)) * 0.84,
      sombra: sombras[Math.floor(ruido(x, y, 72) * sombras.length)],
      borda: acento > 0.98 ? '#f5f5f5' : acento > 0.85 ? '#b8b8b8' : acento > 0.56 ? '#676767' : '#404040',
    }
  })
}

export function TransicaoPixel({ revelar, aoFim }: { revelar: boolean; aoFim: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = tela.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) { aoFim(); return }

    const { width, height } = canvas.getBoundingClientRect()
    const colunas = Math.max(1, Math.round(width / TAMANHO_PIXEL))
    const linhas = Math.max(1, Math.round(height / TAMANHO_PIXEL))
    if (canvas.width !== colunas) canvas.width = colunas
    if (canvas.height !== linhas) canvas.height = linhas
    const grade = criarGrade(colunas, linhas)
    const duracao = revelar ? DURACAO_REVELACAO : DURACAO_COBERTURA_PIXEL
    const inicio = performance.now() + (revelar ? RESPIRO : 0)

    function desenhar(progresso: number, contexto: CanvasRenderingContext2D) {
      contexto.clearRect(0, 0, colunas, linhas)
      for (const pixel of grade) {
        const idade = progresso - pixel.inicio
        if (revelar ? idade >= 0.12 : idade < 0) continue
        contexto.fillStyle = idade >= 0 && idade < 0.11 ? pixel.borda : pixel.sombra
        contexto.fillRect(pixel.x, pixel.y, 1, 1)
      }
    }

    let quadro = 0
    const animar = (agora: number) => {
      const progresso = Math.min(1, (agora - inicio) / duracao)
      desenhar(progresso, ctx)
      if (progresso === 1) aoFim()
      else quadro = requestAnimationFrame(animar)
    }

    desenhar(revelar ? -1 : 0, ctx)
    quadro = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(quadro)
  }, [aoFim, revelar])

  return (
    <canvas
      ref={tela}
      aria-hidden="true"
      data-transicao-pixel={revelar ? 'revelando' : 'cobrindo'}
      className="absolute inset-0 z-20 size-full [image-rendering:pixelated]"
    />
  )
}
