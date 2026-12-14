/**
 * Balões de conversa estilo Apple/iMessage.
 * Clonado de deepraj21/opaline "glass-message" (MIT, 21st.dev) — mesma API e animações,
 * com superfícies sólidas no lugar do vidro líquido (design system Anchieta: sem efeitos de vidro/neon).
 */
import * as React from 'react'
import { cn } from '@/lib/utils'

type Autor = 'usuario' | 'guia'
const Contexto = React.createContext<{ autor: Autor }>({ autor: 'guia' })

export function ListaMensagens({ className, ...props }: React.ComponentProps<'div'>) {
  return <div role="log" aria-live="polite" className={cn('flex flex-col gap-3', className)} {...props} />
}

export function Mensagem({
  autor = 'guia',
  nome,
  rodape,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { autor?: Autor; nome?: React.ReactNode; rodape?: React.ReactNode }) {
  const minha = autor === 'usuario'
  return (
    <Contexto.Provider value={{ autor }}>
      <div className={cn('flex max-w-full items-end gap-2', minha ? 'flex-row-reverse self-end' : 'self-start', className)} {...props}>
        <div className={cn('flex min-w-0 flex-col gap-1', minha ? 'items-end' : 'items-start')}>
          {nome ? <span className="px-3 text-[12px] font-medium text-tinta-2">{nome}</span> : null}
          {children}
          {rodape ? <span className="px-3 text-[11.5px] text-tinta-3">{rodape}</span> : null}
        </div>
      </div>
    </Contexto.Provider>
  )
}

export function Balao({ className, ...props }: React.ComponentProps<'div'>) {
  const { autor } = React.useContext(Contexto)
  const minha = autor === 'usuario'
  return (
    <div
      className={cn(
        'max-w-[min(30rem,82vw)] rounded-[20px] px-3.5 py-2 text-[15.5px] leading-snug tracking-[-0.01em] break-words whitespace-pre-wrap',
        'motion-safe:animate-[msg-in_420ms_cubic-bezier(0.34,1.3,0.64,1)]',
        minha
          ? 'origin-bottom-right rounded-br-md bg-marca text-white'
          : 'origin-bottom-left rounded-bl-md bg-superficie text-tinta',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Texto que vai aparecendo letra a letra. O restante fica invisível ocupando espaço,
 * para o balão nascer no tamanho final e não "tremer" enquanto digita.
 */
export function TextoDigitando({ texto, visiveis }: { texto: string; visiveis: number }) {
  const feito = visiveis >= texto.length
  if (feito) return <>{texto}</>
  return (
    <>
      <span>{texto.slice(0, visiveis)}</span>
      <span aria-hidden className="opacity-0">{texto.slice(visiveis)}</span>
    </>
  )
}

/** Três pontinhos enquanto o outro lado "digita" (ou, do lado da pessoa, enquanto a fala é entendida). */
export function Digitando({ className, lado = 'guia' }: { className?: string; lado?: 'guia' | 'usuario' }) {
  const usuario = lado === 'usuario'
  return (
    <div
      role="status"
      aria-label={usuario ? 'Entendendo o que você disse' : 'Digitando'}
      className={cn(
        'flex h-9 w-fit items-center gap-1 rounded-[20px] px-3.5',
        'motion-safe:animate-[msg-in_420ms_cubic-bezier(0.34,1.3,0.64,1)]',
        usuario ? 'origin-bottom-right self-end rounded-br-md bg-marca text-white' : 'origin-bottom-left self-start rounded-bl-md bg-superficie text-tinta',
        className,
      )}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 rounded-full bg-current motion-safe:animate-[digitando_1.2s_ease-in-out_infinite]"
          style={{ animationDelay: `${i * 0.16}s` }}
        />
      ))}
    </div>
  )
}
