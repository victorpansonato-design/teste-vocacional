/**
 * Barra de abas flutuante estilo iOS, com seleção deslizante.
 * Clonado de deepraj21/opaline "glass-tab-bar" (MIT, 21st.dev) — mesma estrutura e mola
 * (cubic-bezier(0.34,1.3,0.64,1)), em superfície sólida. Abas podem vir bloqueadas.
 */
import * as React from 'react'
import { motion } from 'motion/react'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Aba = { valor: string; rotulo: string; icone: React.ReactNode; bloqueada?: boolean }

export function BarraAbas({
  abas,
  valor,
  aoMudar,
  aoTocarBloqueada,
  className,
}: {
  abas: Aba[]
  valor: string
  aoMudar?: (v: string) => void
  aoTocarBloqueada?: (a: Aba) => void
  className?: string
}) {
  const id = React.useId()
  return (
    <nav className={cn('flex items-center rounded-full bg-superficie p-1 ring-1 ring-linha', className)}>
      {abas.map((a) => {
        const ativa = a.valor === valor
        return (
          <button
            key={a.valor}
            type="button"
            aria-current={ativa ? 'page' : undefined}
            aria-disabled={a.bloqueada || undefined}
            onClick={() => (a.bloqueada ? aoTocarBloqueada?.(a) : aoMudar?.(a.valor))}
            className={cn(
              'relative z-10 flex h-[50px] min-w-[84px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-3',
              'text-[10.5px] font-semibold tracking-[0.01em] outline-none transition-[color,transform] duration-300 active:scale-95',
              ativa ? 'text-tinta' : a.bloqueada ? 'text-tinta-3' : 'text-tinta-2',
            )}
          >
            {ativa && (
              <motion.span
                layoutId={id}
                transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
                className="absolute inset-0 -z-10 rounded-full bg-superficie-2"
              />
            )}
            <span className="relative [&_svg]:size-[22px]">
              {a.icone}
              {a.bloqueada && (
                <Lock className="absolute -right-1.5 -bottom-1 !size-3 rounded-full bg-superficie p-[1px]" strokeWidth={2.5} />
              )}
            </span>
            <span>{a.rotulo}</span>
          </button>
        )
      })}
    </nav>
  )
}
