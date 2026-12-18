import { DECISOES } from '../../src/jogo/teste/decisoes.ts'
import { validarAltitude, type ResultadoAltitude } from '../../src/progresso/formatoAltitude.ts'
import { aprofundar, decisoes, lerInteresses, explorarArea } from './interesses.ts'

export type Resultado = ResultadoAltitude
export const ambientes = DECISOES.find((d) => d.id === 'janela')!.opcoes
export const ideias = {
  R: [
    'Construir e testar',
    'Monte um protótipo de uma luminária com papel. O que você mudaria depois de testar?',
  ],
  I: [
    'Investigar pistas',
    'Escolha um fenômeno da pista e compare duas explicações para ele. Que dado te faria mudar de ideia?',
  ],
  A: [
    'Dar forma a ideias',
    'Crie duas versões de um cartaz para a festa. Que sensação você quis passar em cada uma?',
  ],
  S: ['Ajudar a aprender', 'Ensine um jogo a alguém e pergunte qual parte da explicação fez mais diferença.'],
  E: [
    'Mobilizar pessoas',
    'Convide duas pessoas para organizar um evento. Como vocês chegariam a uma proposta em comum?',
  ],
  C: [
    'Organizar recursos',
    'Desenhe a programação de uma festa com um orçamento curto. O que merece mais tempo e dinheiro?',
  ],
}

const oficinas: Record<string, string> = {
  RI: 'Montar um sensor e investigar por que ele falha em dias frios.',
  RA: 'Construir um letreiro a partir de um desenho seu.',
  RS: 'Montar uma oficina de reparos e ensinar a turma a usar as ferramentas.',
  RE: 'Organizar uma equipe para montar o palco de um festival.',
  RC: 'Montar um kit e conferir as peças em cada etapa.',
  IA: 'Transformar dados sobre o céu em uma animação para o planetário.',
  IS: 'Investigar o que dificulta uma aula e testar outra forma de ensinar.',
  IE: 'Pesquisar o público de um evento e apresentar uma proposta a parceiros.',
  IC: 'Organizar dados de clima e procurar padrões entre as estações.',
  AS: 'Criar um tutorial ilustrado para quem vai aprender um esporte.',
  AE: 'Criar a identidade de uma campanha e apresentar a proposta a uma equipe.',
  AC: 'Desenhar uma exposição e planejar a ordem das obras.',
  SE: 'Reunir voluntários para orientar quem acabou de chegar.',
  SC: 'Montar uma escala de monitoria de acordo com as dificuldades de cada turma.',
  EC: 'Negociar com fornecedores e acompanhar o orçamento de uma festa.',
}

export function interpretar(dados: Resultado) {
  const perfil = lerInteresses(dados.respostas)!
  const { destaques, outros } = perfil
  const complementar = aprofundar(dados.respostas, dados.extras)!
  const marcadas = decisoes.map((d, i) => d.opcoes[dados.respostas[i]])
  const locais = ambientes.filter((a) => dados.ambientes.includes(a.id))
  const vizinhos = outros.filter((g) => destaques[0].escolhas.length - g.escolhas.length === 1)
  const grupos = [...destaques, ...outros]
  const pistas =
    destaques.length > 1
      ? `${destaques.length} interesses empataram com ${destaques[0].escolhas.length} escolhas cada.`
      : vizinhos.length
        ? 'Só uma escolha separa os primeiros interesses.'
        : 'Um interesse apareceu com mais frequência.'
  // Uma cena por pista, sem excluir interesses empatados da leitura completa.
  const lembrancas = [
    [0, 1],
    [2, 3, 4],
    [5, 6, 7],
  ].map((ids) => ids.find((i) => destaques.some((d) => d.tipo === marcadas[i].tipo)) ?? ids[0])
  const conexoes = grupos.filter(
    (g) =>
      g.escolhas.length &&
      (destaques.some((d) => d.tipo === g.tipo) ||
        (destaques.length === 1 && g.escolhas.length === outros[0].escolhas.length)),
  )
  const combinacoes = conexoes.flatMap((a, i) =>
    conexoes.slice(i + 1).map((b) => ({
      titulo: a.nome + ' + ' + b.nome.toLowerCase(),
      exemplo: oficinas[a.tipo + b.tipo] ?? oficinas[b.tipo + a.tipo],
      escolhas: a.escolhas[0] + ' · ' + b.escolhas[0],
    })),
  )
  const caminhos = [...new Set(locais.flatMap((l) => Object.keys(l.areas)))]
  const relacionados = caminhos.flatMap((area) =>
    explorarArea(area, dados.respostas)
      .slice(0, 1)
      .map((c) => c.curso),
  )
  return {
    ...perfil,
    combinacoes,
    complementar,
    marcadas,
    locais,
    vizinhos,
    grupos,
    pistas,
    lembrancas,
    relacionados,
  }
}
export type Leitura = ReturnType<typeof interpretar>
export type Curso = Leitura['destaques'][number]['cursos'][number]

export function lerResultado(json?: string | null) {
  try {
    const r = validarAltitude(JSON.parse(json ?? 'null'))
    return r && aprofundar(r.respostas, r.extras) ? r : null
  } catch {
    return null
  }
}

export function criarResultado(
  respostas: number[],
  coroas = 0,
  melhor = 0,
  manobras = 0,
  metas = 0,
): Resultado {
  const id =
    'altitude-' + (crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2))
  return {
    id,
    em: new Date().toISOString(),
    respostas,
    coroas,
    melhor,
    manobras,
    metas,
    extras: [],
    ambientes: [],
  }
}

const chave = 'altitude.ultimo.v1'
export function ultimoResultado() {
  try {
    return lerResultado(localStorage.getItem(chave))
  } catch {
    return null
  }
}

export function guardar(resultado: Resultado, integrado: boolean, aviso: (salvo: boolean) => void) {
  if (integrado) {
    parent.postMessage({ type: 'altitude:resultado', resultado }, location.origin)
    return
  }
  try {
    localStorage.setItem(chave, JSON.stringify(resultado))
    aviso(true)
  } catch {
    aviso(false)
  }
}
