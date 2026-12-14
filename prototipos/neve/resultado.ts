import { lerInteresses } from './interesses.ts'
import './resultado.css'

function elemento<T extends keyof HTMLElementTagNameMap>(tag: T, texto = '') {
  const el = document.createElement(tag)
  el.textContent = texto
  return el
}

function mostrarEscolhas(nome: string, escolhas: string[]) {
  const bloco = elemento('section')
  const titulo = elemento('h3', nome)
  const total = elemento('span', String(escolhas.length))
  total.setAttribute('aria-label', escolhas.length === 1 ? '1 escolha' : escolhas.length + ' escolhas')
  titulo.append(total)
  bloco.append(titulo)
  if (escolhas.length) bloco.append(elemento('p', escolhas.join(' · ')))
  return bloco
}

export function abrirResultado(respostas: number[]): void {
  if (document.querySelector('#resultado-neve[open]')) return
  const perfil = lerInteresses(respostas)
  const modal = elemento('dialog')
  modal.id = 'resultado-neve'
  modal.setAttribute('aria-labelledby', 'titulo-interesses')
  const faixa = elemento('header')
  const voltar = elemento('button', '‹ Voltar ao pódio')
  voltar.type = 'button'
  voltar.autofocus = true
  voltar.addEventListener('click', () => modal.close())
  faixa.append(voltar, elemento('strong', 'ALTITUDE'))
  const painel = elemento('div')
  const titulo = elemento('h2', 'Seus interesses')
  titulo.id = 'titulo-interesses'
  painel.append(titulo)
  modal.append(faixa, painel)
  if (perfil) {
    const { destaques, outros } = perfil
    const maior = destaques[0].escolhas.length
    const resumo = destaques.length > 1
      ? `Empate entre ${destaques.length} interesses, com ${maior} escolhas cada.`
      : maior - outros[0].escolhas.length === 1
        ? 'Uma escolha a mais fez a diferença. Confira também os outros interesses.'
        : 'Este interesse apareceu mais nas suas escolhas.'
    painel.append(elemento('p', resumo))
    for (const grupo of destaques) painel.append(mostrarEscolhas(grupo.nome, grupo.escolhas))
    const demais = elemento('details')
    demais.append(elemento('summary', 'Ver os outros interesses'))
    for (const grupo of outros) demais.append(mostrarEscolhas(grupo.nome, grupo.escolhas))
    painel.append(demais, elemento('p',
      'Só contam suas oito escolhas. O jogo dá pistas sobre o que te atrai hoje, sem medir sua habilidade.'))

    const cursos = elemento('article')
    cursos.append(elemento('h2', 'Explore no UniAnchieta'),
      elemento('p', 'Estes cursos têm atividades ligadas aos interesses em destaque. Os links abrem em outra aba.'))
    for (const grupo of destaques) {
      cursos.append(elemento('h3', grupo.nome))
      for (const curso of grupo.cursos) {
        const link = elemento('a')
        link.href = curso.url
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        link.append(elemento('strong', curso.nome))
        if (curso.aprende.length) link.append(elemento('span', curso.aprende[0]))
        const seta = elemento('b', '↗')
        seta.setAttribute('aria-hidden', 'true')
        link.append(seta)
        cursos.append(link)
      }
    }
    painel.append(cursos)
  } else {
    painel.append(elemento('p', 'Faltaram escolhas nesta descida. Complete as oito para descobrir seus interesses.'))
  }

  // O jogo ouve Enter e Esc na janela. O diálogo usa o comportamento nativo das duas teclas.
  modal.addEventListener('keydown', event => event.stopPropagation())
  modal.addEventListener('close', () => modal.remove(), { once: true })
  document.body.append(modal)
  modal.showModal()
}
