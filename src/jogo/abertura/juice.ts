/**
 * "Juice": a resposta física a cada ação — vibração (Android; o iPhone não expõe vibração na web) e
 * tremida de tela. Respeita o movimento reduzido.
 */
const reduzido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const VIBRACOES = {
  toque: 12,
  pista: [18, 40, 18],
  alarme: [90, 60, 90, 60, 90],
  desarmar: [30, 30, 60],
  item: [20, 30, 40],
  nivel: [40, 40, 80],
  luz: 35,
} as const

export function vibrar(p: keyof typeof VIBRACOES) {
  try { (navigator as Navigator & { vibrate?: (v: number | readonly number[]) => boolean }).vibrate?.(VIBRACOES[p] as number | number[]) } catch { /* sem vibração */ }
}

/** Treme um elemento (a cena) por `ms`, com força em px. */
export function tremer(el: HTMLElement | null, forca = 6, ms = 380) {
  if (!el || reduzido()) return
  el.animate(
    Array.from({ length: 8 }, (_, k) => {
      const f = forca * (1 - k / 8)
      return { transform: `translate(${(Math.random() * 2 - 1) * f}px, ${(Math.random() * 2 - 1) * f}px)` }
    }).concat({ transform: 'translate(0, 0)' }),
    { duration: ms, easing: 'ease-out' },
  )
}
