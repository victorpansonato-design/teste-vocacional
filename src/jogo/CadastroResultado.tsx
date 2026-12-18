import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Desbloqueio } from './final/Desbloqueio'

export function CadastroResultado({ aoFechar }: { aoFechar: (liberado: boolean) => void }) {
  const voltar = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    voltar.current?.focus()
  }, [])

  // O formulário da HQ termina a animação com um callback assíncrono.
  function fechar(liberado: boolean) {
    if (voltar.current) aoFechar(liberado)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-titulo"
      onKeyDown={(e) => {
        if (e.key === 'Escape') fechar(false)
      }}
      className="absolute inset-0 z-20 bg-[#041432]/70"
    >
      <button
        ref={voltar}
        type="button"
        onClick={() => fechar(false)}
        className="absolute left-3 top-[env(safe-area-inset-top)] flex h-12 items-center gap-1 font-bold text-white"
      >
        <ArrowLeft size={18} aria-hidden="true" /> Voltar
      </button>
      <div className="absolute inset-x-0 bottom-0 top-12">
        <Desbloqueio aoDesbloquear={() => fechar(true)} />
      </div>
    </div>
  )
}
