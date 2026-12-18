import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import altitude from '../../prototipos/neve/Altitude.html?url&no-inline'
import type { GuiaId } from '@/conversa/roteiro'
import type { ResultadoAltitude } from '@/progresso/altitude'
import { CadastroResultado } from './CadastroResultado'
import { ponteAltitude } from './ponteAltitude'

type Props = {
  guia: GuiaId
  mudo: boolean
  resultado?: ResultadoAltitude
  aoSair: (mudo: boolean) => void
}

export function Altitude({ guia, mudo, resultado, aoSair }: Props) {
  const pista = useRef<HTMLIFrameElement>(null)
  const [responder, setResponder] = useState<((liberado: boolean) => void) | null>(null)
  const sair = useEffectEvent(aoSair)
  useLayoutEffect(() => {
    const janela = pista.current?.contentWindow
    if (!janela) return
    const receber = ponteAltitude(janela, location.origin, guia, sair, (fn) => setResponder(() => fn))
    window.addEventListener('message', receber)
    return () => window.removeEventListener('message', receber)
  }, [guia])

  return (
    <>
      <iframe
        title="Rota Radical • Altitude"
        ref={pista}
        allow="web-share"
        inert={!!responder}
        data-jogo="altitude"
        data-guia={guia}
        data-mudo={String(mudo)}
        data-resultado={resultado && JSON.stringify(resultado)}
        src={altitude}
        className="block size-full border-0 bg-[#041432]"
      />
      {responder && (
        <CadastroResultado
          aoFechar={(liberado) => {
            setResponder(null)
            responder(liberado)
            pista.current?.focus()
          }}
        />
      )}
    </>
  )
}
