/**
 * Controle segmentado (pílula que desliza até a opção escolhida).
 * Clonado de balick/segmented-control (21st.dev) — mesma acessibilidade (radiogroup, setas, Home/End)
 * e mola; cores no padrão Anchieta.
 */
import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export type OpcaoSegmentada<T extends string> = { valor: T; rotulo: React.ReactNode; selo?: React.ReactNode }

export function ControleSegmentado<T extends string>({
  valor,
  aoMudar,
  opcoes,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'onChange'> & { valor: T; aoMudar: (v: T) => void; opcoes: OpcaoSegmentada<T>[] }) {
  const pilulaId = React.useId()
  const reduzir = useReducedMotion()
  const botoes = React.useRef<(HTMLButtonElement | null)[]>([])

  function selecionar(i: number) {
    const o = opcoes[(i + opcoes.length) % opcoes.length]
    aoMudar(o.valor)
    botoes.current[opcoes.indexOf(o)]?.focus()
  }
  function teclas(e: React.KeyboardEvent, i: number) {
    const mov: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: opcoes.length - 1 }
    if (e.key in mov) { e.preventDefault(); selecionar(mov[e.key]) }
  }

  return (
    <div role="radiogroup" className={cn('flex rounded-full bg-superficie p-1 ring-1 ring-linha', className)} {...props}>
      {opcoes.map((o, i) => {
        const sel = o.valor === valor
        return (
          <button
            key={o.valor}
            ref={(n) => { botoes.current[i] = n }}
            type="button"
            role="radio"
            aria-checked={sel}
            tabIndex={sel ? 0 : -1}
            onClick={() => aoMudar(o.valor)}
            onKeyDown={(e) => teclas(e, i)}
            className={cn(
              'relative h-11 flex-1 rounded-full px-4 text-[15px] font-semibold transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-white/40',
              sel ? 'text-fundo' : 'text-tinta-2 active:text-tinta',
            )}
          >
            {sel && (
              <motion.span
                layoutId={pilulaId}
                transition={reduzir ? { duration: 0 } : { type: 'spring', bounce: 0.2, duration: 0.4 }}
                className="absolute inset-0 rounded-full bg-tinta"
              />
            )}
            <span className="relative flex items-center justify-center gap-2">
              {o.rotulo}
              {o.selo}
            </span>
          </button>
        )
      })}
    </div>
  )
}
