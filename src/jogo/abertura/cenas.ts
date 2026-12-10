/**
 * Roteiro visual da abertura: os quadros (arte original, inteira), onde ficam os pontos clicáveis
 * e para onde a câmera olha. Tudo em fração da arte (0..1), medido nas imagens finais.
 */
import arteGerada from './arte.gerada.json'
import type { Arte, Camera } from './camera'

export type PlanoId = 'close' | 'chegada' | 'puxador' | 'escada' | 'oficina' | 'prototipo' | 'escuta'

const quadros = arteGerada.quadros as Record<PlanoId, { w: number; h: number }>
export const ARTES: Record<PlanoId, Arte> = Object.fromEntries(
  (Object.keys(quadros) as PlanoId[]).map((id) => [id, { src: `/jogo/abertura/${id}.webp`, w: quadros[id].w, h: quadros[id].h }]),
) as Record<PlanoId, Arte>

export type Alvo = { plano: PlanoId; x: number; y: number; rotulo: string; dica: string }

/** Pontos de toque (no centro do objeto) e enquadramentos de cada momento. */
export const CENA = {
  close: {
    inicio: { x: 0.53, y: 0.4, z: 1.04 },
    fim: { x: 0.55, y: 0.42, z: 1.14 },
  },
  chegada: {
    rosto: { x: 0.74, y: 0.37, z: 2.1 },
    geral: { x: 0.52, y: 0.52, z: 1 },
    porta: { plano: 'chegada', x: 0.37, y: 0.56, rotulo: 'Entrar', dica: 'Toque na porta' } satisfies Alvo,
    naPorta: { x: 0.37, y: 0.55, z: 2.3 },
  },
  puxador: {
    chegada: { x: 0.5, y: 0.5, z: 1.25 },
    pronto: { x: 0.47, y: 0.5, z: 1 },
    alca: { plano: 'puxador', x: 0.41, y: 0.45, rotulo: 'Abrir', dica: 'Puxe a porta' } satisfies Alvo,
    abrindo: { x: 0.33, y: 0.5, z: 1.1 },
    fresta: { x: 0.12, y: 0.58, z: 2.7 },
  },
  escada: {
    chegada: { x: 0.52, y: 0.66, z: 1.75 },
    geral: { x: 0.5, y: 0.5, z: 1 },
    porta: { plano: 'escada', x: 0.9, y: 0.34, rotulo: 'Subir', dica: 'Suba até a luz' } satisfies Alvo,
    subindo: { x: 0.88, y: 0.34, z: 2.6 },
  },
  oficina: {
    chegada: { x: 0.46, y: 0.47, z: 1.5 },
    geral: { x: 0.5, y: 0.5, z: 1 },
    observa: { x: 0.36, y: 0.5, z: 1.1 },
    bancadaPrototipo: { x: 0.2, y: 0.5, z: 1.9 },
    bancadaEscuta: { x: 0.76, y: 0.5, z: 1.9 },
    alvoPrototipo: { plano: 'oficina', x: 0.235, y: 0.5, rotulo: 'Montar e testar', dica: '' } satisfies Alvo,
    alvoEscuta: { plano: 'oficina', x: 0.74, y: 0.49, rotulo: 'Ouvir quem vai usar', dica: '' } satisfies Alvo,
  },
  prototipo: {
    inicio: { x: 0.47, y: 0.47, z: 1.12 },
    fim: { x: 0.41, y: 0.45, z: 1.34 },
    /** LED do protótipo (acende no inserto). */
    led: { x: 0.39, y: 0.445 } as { x: number; y: number } | null,
  },
  escuta: {
    inicio: { x: 0.55, y: 0.55, z: 1.08 },
    fim: { x: 0.6, y: 0.6, z: 1.22 },
  },
} as const satisfies Record<PlanoId, Record<string, Camera | Alvo | { x: number; y: number } | null>>
