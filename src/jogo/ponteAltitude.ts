import type { GuiaId } from '@/conversa/roteiro'
import { idAltitude, salvarAltitude } from '@/progresso/altitude'
import { cadastroCompleto } from '@/progresso/salvo'

export function ponteAltitude(
  pista: Window,
  origem: string,
  guia: GuiaId,
  sair: (mudo: boolean) => void,
  pedirCadastro: (responder: (liberado: boolean) => void) => void,
) {
  return (e: MessageEvent) => {
    if (e.origin !== origem || e.source !== pista) return
    const mensagem = e.data
    switch (mensagem?.type) {
      case 'altitude:sair':
        sair(Boolean(mensagem.muted))
        break
      case 'altitude:resultado': {
        const id = mensagem.resultado?.id
        const salvo = salvarAltitude(mensagem.resultado, guia)
        pista.postMessage({ type: 'altitude:salvo', id: typeof id === 'string' ? id : '', salvo }, origem)
        break
      }
      case 'altitude:desbloquear': {
        const id = mensagem.id
        if (!idAltitude(id)) return
        const responder = (liberado: boolean) =>
          pista.postMessage({ type: 'altitude:desbloqueado', id, liberado }, origem)
        if (cadastroCompleto()) responder(true)
        else pedirCadastro(responder)
        break
      }
    }
  }
}
