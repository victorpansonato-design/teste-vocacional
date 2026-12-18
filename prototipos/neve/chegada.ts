import { guardar, lerResultado, type Resultado, ultimoResultado } from './perfil.ts'
import { abrirFinal } from './wrapped.tsx'

export function prepararChegada(
  host: HTMLIFrameElement | null,
  som: (i: number) => void,
  mudo: () => boolean,
) {
  const integrado = host?.dataset.jogo === 'altitude'
  const botao = (id: string) => document.getElementById(id) as HTMLButtonElement
  const anterior = !integrado && ultimoResultado()
  const revisao = lerResultado(host?.dataset.resultado)
  let atual: Resultado | null = null
  let salvo: boolean | null = null
  let pendente: (() => void) | null = null
  let fechar: (() => void) | null = null
  let liberado = !integrado
  let temporizador = 0
  const situacao = (ok: boolean) => {
    salvo = ok
    botao('salvamento').textContent = ok ? 'Salvo neste navegador' : 'Histórico indisponível neste navegador'
    if (!integrado) botao('ultimo').hidden = !ok
  }
  function atualizar(dados: Resultado) {
    atual = dados
    guardar(dados, integrado, situacao)
  }
  if (integrado)
    window.addEventListener('message', (e) => {
      if (e.source !== parent || e.origin !== location.origin || !atual || e.data?.id !== atual.id) return
      if (e.data.type === 'altitude:salvo') situacao(e.data.salvo === true)
      if (e.data.type === 'altitude:desbloqueado' && pendente) {
        const continuar = pendente
        pendente = null
        if (e.data.liberado === true) {
          liberado = true
          continuar()
        } else fechar?.()
      }
    })
  function abrir(dados: Resultado, rever = false) {
    if (fechar) return
    clearTimeout(temporizador)
    atual = dados
    fechar = abrirFinal({
      dados,
      atualizar,
      rever,
      salvo: rever ? true : salvo,
      som,
      mudo: mudo(),
      alternar: () => botao('sound').click(),
      fechar() {
        fechar = pendente = null
        if (revisao) botao('exitGame').click()
        else botao(rever ? 'ultimo' : 'perfil').focus({ preventScroll: true })
      },
      liberar(continuar) {
        if (liberado) return continuar()
        pendente = continuar
        parent.postMessage({ type: 'altitude:desbloquear', id: dados.id }, location.origin)
      },
    })
  }
  botao('perfil').onclick = () => {
    if (atual) abrir(atual)
  }
  botao('ultimo').hidden = !anterior
  botao('ultimo').onclick = () => {
    const dados = ultimoResultado()
    if (dados) abrir(dados, true)
  }
  return {
    historico() {
      if (!host?.dataset.resultado) return false
      if (revisao) abrir(revisao, true)
      else botao('exitGame').click()
      return true
    },
    concluir(dados: Resultado) {
      salvo = null
      botao('salvamento').textContent = ''
      atualizar(dados)
      // A pessoa vê a chegada e pode abrir imediatamente ou voltar ao pódio.
      const abrirSeAtivo = () => {
        if (atual === dados && !botao('finish').hidden && !document.querySelector('dialog[open]'))
          abrir(dados)
      }
      temporizador = window.setTimeout(abrirSeAtivo, 2150)
    },
  }
}
