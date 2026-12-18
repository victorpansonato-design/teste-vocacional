import catalogo from '../../src/jogo/teste/cursos.gerados.json' with { type: 'json' }

const tipos = ['R', 'I', 'A', 'S', 'E', 'C'] as const
type Tipo = (typeof tipos)[number]
type Opcao = { texto: string; foto: string; tipo: Tipo }
type Decisao = { titulo: string; pergunta: string; opcoes: Opcao[] }

// A ordem dos trios segue docs/pesquisa/rota-radical.md, seção 05.
export const decisoes: Decisao[] = [
  {
    titulo: 'FESTA DAS LUZES',
    pergunta: 'A vila vai acender hoje. Que parte você quer fazer?',
    opcoes: [
      { texto: 'Montar as lanternas', foto: 'd2-medir', tipo: 'R' },
      { texto: 'Desenhar as projeções', foto: 'd8-manual', tipo: 'A' },
      { texto: 'Ensinar a turma', foto: 'd9-sala-de-aula', tipo: 'S' },
    ],
  },
  {
    titulo: 'RÁDIO DA VILA',
    pergunta: 'A rádio anuncia a festa. O que te anima?',
    opcoes: [
      { texto: 'Investigar o chiado', foto: 'd9-tecnologia', tipo: 'I' },
      { texto: 'Ouvir os moradores', foto: 'ouvir', tipo: 'S' },
      { texto: 'Montar a programação', foto: 'd7-voluntarios', tipo: 'C' },
    ],
  },
  {
    titulo: 'GRUTA DE CRISTAL',
    pergunta: 'A gruta entra na rota da festa. O que você topa?',
    opcoes: [
      { texto: 'Filmar o passeio', foto: 'd4-video', tipo: 'A' },
      { texto: 'Planejar as visitas', foto: 'd7-app', tipo: 'C' },
      { texto: 'Recrutar os guias', foto: 'd2-ligar', tipo: 'E' },
    ],
  },
  {
    titulo: 'SALTO NA GRUTA',
    pergunta: 'Tem show de luz nos cristais. Que parte é sua?',
    opcoes: [
      { texto: 'Coordenar o ensaio', foto: 'd9-empresa', tipo: 'E' },
      { texto: 'Estudar os reflexos', foto: 'd9-laboratorio', tipo: 'I' },
      { texto: 'Montar os refletores', foto: 'd9-obra', tipo: 'R' },
    ],
  },
  {
    titulo: 'SAÍDA DA GRUTA',
    pergunta: 'A trilha de gelo leva ao porto. O que você faz?',
    opcoes: [
      { texto: 'Orientar iniciantes', foto: 'd6-cuidar', tipo: 'S' },
      { texto: 'Ajustar os rádios', foto: 'montar-testar', tipo: 'R' },
      { texto: 'Organizar os kits', foto: 'd6-samu', tipo: 'C' },
    ],
  },
  {
    titulo: 'PORTO DAS ESTRELAS',
    pergunta: 'A festa vai ser no cais. O que te atrai?',
    opcoes: [
      { texto: 'Planejar os gastos', foto: 'd4-orcamento', tipo: 'C' },
      { texto: 'Negociar parcerias', foto: 'd4-parcerias', tipo: 'E' },
      { texto: 'Analisar os ventos', foto: 'd2-grafico', tipo: 'I' },
    ],
  },
  {
    titulo: 'OBSERVATÓRIO',
    pergunta: 'Um cometa vai passar. Como você participa?',
    opcoes: [
      { texto: 'Estudar a órbita', foto: 'd5-permissao', tipo: 'I' },
      { texto: 'Fotografar o céu', foto: 'd9-estudio', tipo: 'A' },
      { texto: 'Instalar a antena', foto: 'd7-antenas', tipo: 'R' },
    ],
  },
  {
    titulo: 'FESTA NO PORTO',
    pergunta: 'Lia chegou ao porto! Como você entra na festa?',
    opcoes: [
      { texto: 'Acolher visitantes', foto: 'd9-social', tipo: 'S' },
      { texto: 'Mobilizar a equipe', foto: 'd9-redacao', tipo: 'E' },
      { texto: 'Ilustrar a festa', foto: 'd3-bonito', tipo: 'A' },
    ],
  },
]

const nomes = {
  R: 'Trabalho prático',
  I: 'Investigação',
  A: 'Criação artística',
  S: 'Apoio e ensino',
  E: 'Liderança e negociação',
  C: 'Organização',
}

const cursos = catalogo.filter(curso => /^https:\/\/anchieta\.br\/graduacao\/[a-z0-9-]+\/$/.test(curso.url))

// A exploração por área não pontua nem desempata interesses.
export const areas = {
  comunicacao: 'Comunicação e criação', direito: 'Direito', educacao: 'Educação',
  engenharias: 'Engenharias', humanas: 'Humanas', negocios: 'Negócios',
  saude: 'Saúde', tecnologia: 'Tecnologia',
}

export function explorarArea(area: string, respostas: number[]) {
  const perfil = contarEscolhas(respostas)
  if (!perfil || !Object.hasOwn(areas, area)) return []
  const grupos = [...perfil.destaques, ...perfil.outros]
  const evidencias = (codigo: string) => grupos.filter(g => g.escolhas.length && codigo.includes(g.tipo))
  return cursos.filter(c => c.area === area).map(curso => {
    const relacoes = evidencias(curso.codigo)
    const mencoes = relacoes.reduce((n, g) => n + g.escolhas.length, 0)
    return { curso, mencoes }
  }).sort((a,b) => b.mencoes - a.mencoes || a.curso.nome.localeCompare(b.curso.nome, 'pt-BR'))
}

function contarEscolhas(respostas: number[]) {
  if (!Array.isArray(respostas) || respostas.length !== decisoes.length) return null
  const grupos = tipos.map(tipo => ({ tipo, nome: nomes[tipo], escolhas: [] as string[] }))
  for (const [i, decisao] of decisoes.entries()) {
    const indice = respostas[i]
    if (!Number.isInteger(indice) || indice < 0 || indice >= decisao.opcoes.length) return null
    const opcao = decisao.opcoes[indice]
    grupos[tipos.indexOf(opcao.tipo)].escolhas.push(opcao.texto)
  }

  const maior = Math.max(...grupos.map(g => g.escolhas.length))
  const destaques = grupos.filter(g => g.escolhas.length === maior)
  const outros = grupos.filter(g => g.escolhas.length < maior)
    .sort((a, b) => b.escolhas.length - a.escolhas.length)

  return { destaques, outros }
}

// A ordem do arquivo de origem não decide quais exemplos aparecem.
const familias = [...new Set(cursos.map(c => c.codigo))].sort().map(codigo => ({
  codigo,
  lista: cursos.filter(c => c.codigo === codigo).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
}))

// Cursos de mesmo código têm a mesma afinidade. Para dar espaço aos equivalentes,
// use faixas fixas para 2, 3 ou 4 escolhas na primeira letra, sem voltar ao início.
function equivalentes(lista: typeof cursos, principal: number, terceira: number) {
  if (lista.length <= 2) return lista
  const faixa = Math.ceil(lista.length / 3)
  const posicao = (principal - 2) * faixa + (faixa > 1 ? terceira - 1 : 0)
  const inicio = Math.max(0, Math.min(lista.length - 1, posicao))
  return [...lista.slice(inicio), ...lista.slice(0, inicio).reverse()]
}

export function lerInteresses(respostas: number[]) {
  const perfil = contarEscolhas(respostas)
  if (!perfil) return null
  const { destaques, outros } = perfil
  const pontos = Object.fromEntries([...destaques, ...outros].map(g => [g.tipo, g.escolhas.length]))
  const quantidade = Math.ceil(3 / destaques.length)
  const exemplos = destaques.map(grupo => {
    // Com o mesmo apoio, mostrar um de cada código antes de repetir.
    // Priorizar famílias com mais cursos em disputa, depois a ordem fixa dos códigos.
    const ordenados = familias.filter(f => f.codigo[0] === grupo.tipo)
      .flatMap(({ codigo, lista }) => {
        const apoio = 2 * pontos[codigo[1]] + pontos[codigo[2]]
        return equivalentes(lista, grupo.escolhas.length, pontos[codigo[2]])
          .map((curso, ordem) => ({ curso, apoio, ordem, tamanho: lista.length }))
      })
      .sort((a, b) => b.apoio - a.apoio || a.ordem - b.ordem || b.tamanho - a.tamanho)
      .map(item => item.curso)
    // Não ocupar as três vagas com variações do mesmo código na mesma área.
    const variados = ordenados.filter((curso, i) => i < 2 ||
      !ordenados.slice(0, 2).every(outro => outro.area === curso.area && outro.codigo === curso.codigo))
    return { ...grupo, cursos: variados.slice(0, quantidade) }
  })
  return { destaques: exemplos, outros }
}

// Cada cena pode comparar diferentes hipóteses sem mudar a situação da pergunta.
const cenasExtras: { pergunta: string; atividades: Record<Tipo, string> }[] = [
  {
    pergunta: 'Lia quer abrir uma pista à noite. O que você topa fazer?',
    atividades: {
      R: 'Instalar as luzes nas curvas',
      I: 'Descobrir onde a neve congela primeiro',
      A: 'Criar os desenhos das placas',
      S: 'Acompanhar quem tem receio de descer',
      E: 'Conseguir parceiros para a pista',
      C: 'Organizar os horários de largada',
    },
  },
  {
    pergunta: 'A vila vai ter uma oficina de pranchas. O que te anima?',
    atividades: {
      R: 'Trocar as peças das pranchas',
      I: 'Comparar o efeito de diferentes ceras',
      A: 'Inventar estampas para as pranchas',
      S: 'Ensinar a cuidar da prancha',
      E: 'Negociar materiais com as lojas',
      C: 'Controlar os empréstimos de pranchas',
    },
  },
  {
    pergunta: 'Lia vai gravar um curta sobre a gruta. Que parte você quer fazer?',
    atividades: {
      R: 'Montar o trilho da câmera',
      I: 'Investigar como os cristais se formam',
      A: 'Compor a trilha sonora',
      S: 'Ajudar quem tem vergonha de gravar',
      E: 'Reunir a equipe de filmagem',
      C: 'Planejar a sequência das gravações',
    },
  },
  {
    pergunta: 'O porto vai exibir as melhores descidas. Como você participa?',
    atividades: {
      R: 'Montar o telão no cais',
      I: 'Analisar as trajetórias dos saltos',
      A: 'Criar a abertura dos vídeos',
      S: 'Explicar as manobras ao público',
      E: 'Convencer atletas a participar',
      C: 'Catalogar os vídeos por pista',
    },
  },
]

type Evidencia = Pick<Opcao, 'texto' | 'tipo'>
type Aprofundamento = {
  recomendado: boolean
  proxima: { pergunta: string; opcoes: Evidencia[] } | null
  evidencias: Evidencia[]
}

export function aprofundar(respostas: number[], extras: number[]): Aprofundamento | null {
  const perfil = contarEscolhas(respostas)
  if (!perfil || !Array.isArray(extras)) return null
  const { destaques, outros } = perfil
  const empate = destaques.length > 1
  const segundo = outros[0].escolhas.length
  const recomendado = empate || destaques[0].escolhas.length - segundo === 1

  // Comparar TODOS os empatados. Se só há um líder, incluir o segundo lugar inteiro.
  // Com apenas uma escolha em segundo, reabrir os seis sem repetir nenhum par.
  const hipoteses = empate ? destaques
    : [...destaques, ...outros.filter(g => segundo === 1 || g.escolhas.length === segundo)]
  const n = hipoteses.length
  // Em cada bloco completo, todos aparecem igualmente e trocam de posição.
  // Nenhuma resposta extra muda as oportunidades das próximas.
  const rodadas = n === 6
    ? [[1, 0, 2], [5, 2, 3], [0, 3, 4], [4, 5, 1]]
    : hipoteses.map((_, i) => n === 2 ? [i, 1 - i] : [i, (i + 1) % n, (i + 2) % n])
  if (extras.length > rodadas.length) return null

  const evidencias: Evidencia[] = []
  for (const [i, rodada] of rodadas.entries()) {
    const { pergunta, atividades } = cenasExtras[i]
    const opcoes = rodada.map(indice => {
      const tipo = hipoteses[indice].tipo
      return { texto: atividades[tipo], tipo }
    })
    if (i === extras.length) return { recomendado, proxima: { pergunta, opcoes }, evidencias }
    const escolha = extras[i]
    if (!Number.isInteger(escolha) || escolha < 0 || escolha >= opcoes.length) return null
    evidencias.push(opcoes[escolha])
  }
  return { recomendado, proxima: null, evidencias }
}
