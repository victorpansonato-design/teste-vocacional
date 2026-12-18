import type { Treino } from './treino.ts'
import './guia.css'

const falas = {
  direita: ['1/3', 'Vire à direita', 'Segure a seta amarela'],
  soltar: ['2/3', 'Solte a seta', 'A prancha volta ao centro'],
  coroas: ['2/3', 'Siga as coroas', '5 seguidas ativam o turbo'],
  esquerda: ['3/3', 'Vire à esquerda', 'Segure a seta amarela'],
  boa: ['✓', 'Boa curva!', 'Agora é com você'],
  turbo: ['✓', 'Turbo ativado!', 'Continue seguindo as coroas'],
  salto: ['', 'Salto automático', 'No ar, escolha uma atividade'],
}

export function criarGuia(nina: boolean) {
  const el = document.createElement('aside')
  el.id = 'guia'
  el.hidden = true
  el.innerHTML = `
    <div id="skyOrb" class="${nina ? 'rosa' : 'azul'}" aria-hidden="true"></div>
    <div role="status" aria-atomic="true"><b></b><strong></strong><span></span></div>
    <div class="gesto" aria-hidden="true">
      <svg viewBox="0 0 52 52">
        <path d="M15 22V9a4 4 0 0 1 8 0v10a4 4 0 0 1 8-1 4 4 0 0 1 8 2 4 4 0 0 1 8 2v8c0 9-6 17-16 17h-4c-6 0-10-3-14-8L4 27c-3-5 3-9 7-5l4 4Z"/>
      </svg>
    </div>`
  document.getElementById('ride')!.append(el)
  const pad = document.getElementById('pad')!
  const titulo = el.querySelector('strong')!
  const frase = el.querySelector('span')!
  const passo = el.querySelector('b')!
  const nome = nina ? 'Nina' : 'Theo'
  let anterior = ''
  return (treino: Treino, s: number, turbo: boolean, visivel: boolean) => {
    const dica = visivel ? treino.dica(s, turbo) : ''
    if (dica === anterior) return
    anterior = dica
    el.hidden = !dica
    el.dataset.dica = dica
    pad.dataset.dica = dica
    if (dica && dica !== 'livre') {
      const [numero, acao, detalhe] = falas[dica]
      passo.textContent = numero
      titulo.textContent = acao
      frase.textContent = detalhe
      el.setAttribute('aria-label', nome)
    }
  }
}
