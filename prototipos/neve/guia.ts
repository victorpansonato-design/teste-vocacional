import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { Orbe } from '../../src/components/orbe/Orbe'
import type { Treino } from './treino.ts'
import './guia.css'

const falas = {
  direita: ['Arraste para a direita', 'Use a pista toda ou a seta →'],
  soltar: ['Agora solte', 'A prancha volta para o centro'],
  coroas: ['Siga as coroas', '5 seguidas ativam o turbo'],
  esquerda: ['Vire à esquerda', 'Arraste para o outro lado ou use ←'],
  boa: ['Boa curva!', 'Agora é com você'],
  turbo: ['Turbo ativado!', 'Continue seguindo as coroas'],
  salto: ['Salto automático', 'No ar, escolha uma foto e confirme'],
}

export function criarGuia(nina: boolean) {
  const el = document.createElement('aside')
  el.id = 'guia'
  el.hidden = true
  el.innerHTML = `
    <div id="skyOrb"></div>
    <div role="status" aria-atomic="true"><strong></strong><span></span></div>
    <div class="gesto" aria-hidden="true">
      <i></i><svg viewBox="0 0 52 52">
        <path d="M15 22V9a4 4 0 0 1 8 0v10a4 4 0 0 1 8-1 4 4 0 0 1 8 2 4 4 0 0 1 8 2v8c0 9-6 17-16 17h-4c-6 0-10-3-14-8L4 27c-3-5 3-9 7-5l4 4Z"/>
      </svg>
    </div>`
  document.getElementById('ride')!.append(el)
  const pad = document.getElementById('pad')!
  const titulo = el.querySelector('strong')!
  const frase = el.querySelector('span')!
  const host = el.querySelector<HTMLElement>('#skyOrb')!
  const orb = createRoot(host)
  new ResizeObserver(([entry]) => {
    host.style.setProperty('--escala', String(entry.contentRect.width / 48))
  }).observe(host)
  const nome = nina ? 'Nina' : 'Theo'
  let anterior = ''
  return (treino: Treino, s: number, turbo: boolean, visivel: boolean) => {
    const dica = visivel ? treino.dica(s, turbo) : ''
    if (treino.esperando && visivel)
      el.style.setProperty('--acerto', String(treino.progresso))
    if (dica === anterior) return
    if (!dica) orb.render(null)
    else if (!anterior) orb.render(createElement(Orbe, {
      estado: 'ocioso', nivelGuia: () => 0, nivelMic: () => 0,
      tamanho: 48, paleta: nina ? 'rosa' : 'azul', semEntrada: true,
    }))
    anterior = dica
    el.hidden = !dica
    el.dataset.dica = dica
    pad.dataset.dica = dica
    if (dica && dica !== 'livre') {
      const [acao, detalhe] = falas[dica]
      titulo.textContent = acao
      frase.textContent = detalhe
      el.setAttribute('aria-label', nome)
    }
  }
}
