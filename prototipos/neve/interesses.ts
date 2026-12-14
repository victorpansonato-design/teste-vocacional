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
    pergunta: 'A rádio vai ao ar. O que te anima?',
    opcoes: [
      { texto: 'Investigar ruídos', foto: 'd9-tecnologia', tipo: 'I' },
      { texto: 'Ouvir os moradores', foto: 'ouvir', tipo: 'S' },
      { texto: 'Listar os pedidos', foto: 'd7-voluntarios', tipo: 'C' },
    ],
  },
  {
    titulo: 'GRUTA DE CRISTAL',
    pergunta: 'A gruta abre pra visitas. O que você topa?',
    opcoes: [
      { texto: 'Filmar a entrada', foto: 'd4-video', tipo: 'A' },
      { texto: 'Agendar visitas', foto: 'd7-app', tipo: 'C' },
      { texto: 'Recrutar guias', foto: 'd2-ligar', tipo: 'E' },
    ],
  },
  {
    titulo: 'SALTO NA GRUTA',
    pergunta: 'Vai ter show de luz. Que parte é sua?',
    opcoes: [
      { texto: 'Liderar a equipe', foto: 'd9-empresa', tipo: 'E' },
      { texto: 'Estudar os cristais', foto: 'd9-laboratorio', tipo: 'I' },
      { texto: 'Erguer o palco', foto: 'd9-obra', tipo: 'R' },
    ],
  },
  {
    titulo: 'SAÍDA DA GRUTA',
    pergunta: 'A trilha segue no gelo. O que você prefere?',
    opcoes: [
      { texto: 'Guiar iniciantes', foto: 'd6-cuidar', tipo: 'S' },
      { texto: 'Ajustar os rádios', foto: 'montar-testar', tipo: 'R' },
      { texto: 'Conferir os kits', foto: 'd6-samu', tipo: 'C' },
    ],
  },
  {
    titulo: 'PORTO DAS ESTRELAS',
    pergunta: 'A festa vai ser ao ar livre. O que te atrai?',
    opcoes: [
      { texto: 'Calcular os custos', foto: 'd4-orcamento', tipo: 'C' },
      { texto: 'Negociar apoio', foto: 'd4-parcerias', tipo: 'E' },
      { texto: 'Analisar os ventos', foto: 'd2-grafico', tipo: 'I' },
    ],
  },
  {
    titulo: 'OBSERVATÓRIO',
    pergunta: 'Um cometa vem aí. Como você participa?',
    opcoes: [
      { texto: 'Estudar a órbita', foto: 'd5-permissao', tipo: 'I' },
      { texto: 'Fotografar o céu', foto: 'd9-estudio', tipo: 'A' },
      { texto: 'Instalar a antena', foto: 'd7-antenas', tipo: 'R' },
    ],
  },
  {
    titulo: 'FESTA NO PORTO',
    pergunta: 'O porto se iluminou! O que você quer fazer?',
    opcoes: [
      { texto: 'Servir a ceia', foto: 'd9-social', tipo: 'S' },
      { texto: 'Chamar o público', foto: 'd9-redacao', tipo: 'E' },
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

// Optional exploration after the finish. The chosen area is never added to
// the profile and never used to resolve a tie between interests.
export const areas = {
  comunicacao: 'Comunicação e criação', direito: 'Direito', educacao: 'Educação',
  engenharias: 'Engenharias', humanas: 'Humanas', negocios: 'Negócios',
  saude: 'Saúde', tecnologia: 'Tecnologia',
}

export function explorarArea(area: string, respostas: number[]) {
  const perfil = lerInteresses(respostas)
  if (!perfil || !Object.hasOwn(areas, area)) return []
  const grupos = [...perfil.destaques, ...perfil.outros]
  const evidencias = (codigo: string) => grupos.filter(g => g.escolhas.length && codigo.includes(g.tipo))
  return cursos.filter(c => c.area === area).map(curso => {
    const relacoes = evidencias(curso.codigo)
    const mencoes = relacoes.reduce((n, g) => n + g.escolhas.length, 0)
    return { curso, mencoes }
  }).sort((a,b) => b.mencoes - a.mencoes || a.curso.nome.localeCompare(b.curso.nome, 'pt-BR'))
}

export function lerInteresses(respostas: number[]) {
  if (respostas.length !== decisoes.length) return null
  const grupos = tipos.map(tipo => ({ tipo, nome: nomes[tipo], escolhas: [] as string[] }))
  for (const [i, decisao] of decisoes.entries()) {
    const indice = respostas[i]
    const opcao = decisao.opcoes[indice]
    if (!Number.isInteger(indice) || !opcao) return null
    grupos[tipos.indexOf(opcao.tipo)].escolhas.push(opcao.texto)
  }

  const pontos = (letra: string) => grupos.find(g => g.tipo === letra)?.escolhas.length ?? 0
  const maior = Math.max(...grupos.map(g => g.escolhas.length))
  const destaques = grupos.filter(g => g.escolhas.length === maior)
  const outros = grupos.filter(g => g.escolhas.length < maior)
    .sort((a, b) => b.escolhas.length - a.escolhas.length)

  // A primeira letra liga o curso ao grupo. As demais ajudam a escolher exemplos.
  // A chave em base cinco identifica apenas as contagens, nunca a habilidade no jogo.
  const chave = grupos.reduce((n, g) => 5 * n + g.escolhas.length, 0)
  // Dispersão multiplicativa para a rotação não depender só dos últimos dígitos.
  const rotacao = (chave * (Math.sqrt(5) - 1) / 2) % 1
  const quantidade = Math.ceil(3 / destaques.length)
  const exemplos = destaques.map(grupo => {
    const lista = cursos.filter(c => c.codigo.startsWith(grupo.tipo))
    const inicio = Math.floor(rotacao * lista.length)
    const apoio = (codigo: string) => 2 * pontos(codigo[1]) + pontos(codigo[2])
    const ordenados = lista.slice(inicio).concat(lista.slice(0, inicio))
      .sort((a, b) => apoio(b.codigo) - apoio(a.codigo))
    // Não ocupar as três vagas com variações do mesmo código na mesma área.
    const variados = ordenados.filter((curso, i) => i < 2 ||
      !ordenados.slice(0, 2).every(outro => outro.area === curso.area && outro.codigo === curso.codigo))
    return { ...grupo, cursos: variados.slice(0, quantidade) }
  })
  return { destaques: exemplos, outros }
}
