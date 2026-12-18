import { interpretar, ideias, type Resultado, type Leitura, type Curso } from './perfil.ts'
import { areas, explorarArea } from './interesses.ts'
import './resultado.css'

function elemento<T extends keyof HTMLElementTagNameMap>(tag: T, texto = '') {
  const el = document.createElement(tag)
  el.textContent = texto
  return el
}

function cursoLink(curso: Curso, perfil: Leitura) {
  const link = elemento('a')
  link.href = curso.url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.append(elemento('strong', curso.nome))
  const ligacoes = perfil.grupos.filter((g) => curso.codigo.includes(g.tipo) && g.escolhas.length)
  const conexoes = ligacoes.map((g) => g.escolhas[0].toLowerCase())
  link.append(elemento('span', curso.aprende.slice(0, 2).join(' • ') || curso.grau))
  if (conexoes.length) link.append(elemento('span', 'Pistas na sua rota — ' + conexoes.join(' · ')))
  const extra = perfil.complementar.evidencias.find((e) => curso.codigo.includes(e.tipo))
  if (extra) link.append(elemento('span', 'Na rodada extra — ' + extra.texto))
  const seta = elemento('b', '↗')
  seta.setAttribute('aria-hidden', 'true')
  link.append(seta)
  return link
}

function explorar(respostas: number[], perfil: Leitura) {
  const area = elemento('div')
  area.className = 'outra-area'
  const label = elemento('label', 'Qual área você quer conhecer?')
  const select = elemento('select')
  select.add(new Option('Explorar outra área', ''))
  for (const [id, nome] of Object.entries(areas)) select.add(new Option(nome, id))
  label.append(select)
  const cards = elemento('div')
  cards.setAttribute('aria-live', 'polite')
  select.onchange = () => {
    cards.replaceChildren()
    const lista = explorarArea(select.value, respostas)
    if (!lista.length) return
    cards.append(
      elemento(
        'p',
        lista.length > 1
          ? 'Os cursos aparecem em ordem de afinidade com os interesses que você marcou. Seu resultado continua o mesmo.'
          : 'Conheça o curso desta área. Seu resultado continua o mesmo.',
      ),
    )
    const mais = elemento('details')
    mais.append(elemento('summary', 'Ver os outros cursos da área'))
    for (const [i, { curso }] of lista.entries()) {
      const bloco = i < 3 ? cards : mais
      bloco.append(cursoLink(curso, perfil))
    }
    if (lista.length > 3) cards.append(mais)
  }
  area.append(label, cards)
  return area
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

export function abrirResultado(
  dados: Resultado,
  fechar: () => void,
  editar: () => void,
  salvo: boolean | null,
): void {
  if (document.querySelector('#resultado-neve[open]')) return
  const perfil = interpretar(dados)
  const modal = elemento('dialog')
  modal.id = 'resultado-neve'
  modal.setAttribute('aria-labelledby', 'titulo-interesses')
  const faixa = elemento('header')
  const voltar = elemento('button', 'Retrospectiva')
  voltar.className = 'cta'
  voltar.type = 'button'
  voltar.autofocus = true
  voltar.addEventListener('click', () => modal.close())
  const sair = elemento('button', 'Fechar ×')
  sair.onclick = () => {
    modal.close()
    fechar()
  }
  faixa.append(voltar, sair)
  const painel = elemento('div')
  const titulo = elemento('h2', 'Seus interesses')
  titulo.id = 'titulo-interesses'
  painel.append(titulo)
  modal.append(faixa, painel)
  {
    const { destaques, outros } = perfil
    const maior = destaques[0].escolhas.length
    const resumo =
      destaques.length > 1
        ? `Empate entre ${destaques.length} interesses, com ${maior} escolhas cada.`
        : maior - outros[0].escolhas.length === 1
          ? 'Uma escolha a mais fez a diferença. Confira também os outros interesses.'
          : 'Este interesse apareceu mais nas suas escolhas.'
    painel.append(elemento('p', resumo))
    for (const grupo of destaques) {
      const bloco = mostrarEscolhas(grupo.nome, grupo.escolhas)
      bloco.append(elemento('p', ideias[grupo.tipo][1]))
      painel.append(bloco)
    }
    const combinar = elemento('details')
    combinar.append(elemento('summary', 'Como juntar seus interesses?'))
    for (const c of perfil.combinacoes) {
      const secao = elemento('section')
      secao.append(elemento('h3', c.titulo), elemento('p', c.escolhas), elemento('p', c.exemplo))
      combinar.append(secao)
    }
    painel.append(combinar)
    if (perfil.complementar.evidencias.length) {
      const mais = elemento('section')
      mais.append(elemento('h3', 'O que apareceu na rodada extra'))
      for (const e of perfil.complementar.evidencias) {
        const g = perfil.grupos.find((g) => g.tipo === e.tipo)!
        mais.append(elemento('p', g.nome + ' · ' + e.texto))
      }
      mais.append(
        elemento('p', 'Essas situações ajudam a comparar interesses sem somar pontos nem desfazer empates.'),
      )
      painel.append(mais)
    }
    const aprofundar = elemento(
      'button',
      perfil.complementar.proxima ? 'Explorar ambientes e perguntas extras →' : 'Rever ambientes →',
    )
    aprofundar.className = 'at-editar'
    aprofundar.onclick = () => {
      modal.close()
      editar()
    }
    painel.append(aprofundar)
    const demais = elemento('details')
    demais.append(elemento('summary', 'Ver os outros interesses'))
    for (const grupo of outros) demais.append(mostrarEscolhas(grupo.nome, grupo.escolhas))
    painel.append(
      demais,
      elemento(
        'p',
        'Só contam suas oito escolhas. O jogo dá pistas sobre o que te atrai hoje, sem medir sua habilidade.',
      ),
    )

    const cursos = elemento('article')
    cursos.append(
      elemento('h2', 'Explore no UniAnchieta'),
      elemento(
        'p',
        'Compare o que se estuda em cada curso com as escolhas que levaram a ele. Os exemplos são sugestões, sem ordem de aptidão. Os links abrem em outra aba.',
      ),
    )
    for (const grupo of destaques) {
      cursos.append(elemento('h3', grupo.nome))
      for (const curso of grupo.cursos) cursos.append(cursoLink(curso, perfil))
    }
    if (perfil.relacionados.length) {
      cursos.append(
        elemento('h3', 'Nos ambientes que você escolheu'),
        elemento('p', perfil.locais.map((l) => l.rotulo).join(' · ')),
      )
      for (const curso of perfil.relacionados) cursos.append(cursoLink(curso, perfil))
    }
    cursos.append(explorar(dados.respostas, perfil))
    cursos.append(
      elemento(
        'p',
        'As sugestões usam os seis grupos de interesses de Holland (RIASEC). O jogo é uma atividade de exploração, sem validação psicométrica.',
      ),
    )
    cursos.append(
      elemento(
        'p',
        'Converse com alguém da área e pergunte como é um dia comum de trabalho. Compare as tarefas com as atividades que você escolheu.',
      ),
    )
    if (salvo !== null)
      cursos.append(
        elemento(
          'p',
          salvo
            ? 'Resultado salvo neste navegador.'
            : 'Seu navegador não permitiu salvar. Baixe o cartão antes de sair.',
        ),
      )
    const concluir = elemento('button', 'Concluir retrospectiva')
    concluir.className = 'at-editar'
    concluir.onclick = sair.onclick
    cursos.append(concluir)
    painel.append(cursos)
  }

  // O jogo ouve Enter e Esc na janela. O diálogo usa o comportamento nativo das duas teclas.
  modal.addEventListener('keydown', (event) => event.stopPropagation())
  modal.addEventListener('close', () => modal.remove(), { once: true })
  document.body.append(modal)
  modal.showModal()
}
