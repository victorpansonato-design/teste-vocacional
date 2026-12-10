/**
 * Conteúdo do teste vocacional: um encontro na oficina, um portal e o resultado.
 *
 * Cursos, links e o que cada curso ensina vêm das páginas oficiais do UniAnchieta,
 * conferidas em 09/12/2026 (lista canônica: https://anchieta.br/graduacao-sitemap.xml).
 * Os "motivos" só citam conteúdos que aparecem na seção "O que você vai aprender"
 * ou no "Perfil Profissional" de cada curso. Nada de nota, preço ou prazo aqui:
 * isso muda e fica no site oficial.
 *
 * As fotos dos portais são do Wikimedia Commons, com licença aberta (veja `creditos`).
 * Não mostram o UniAnchieta: ilustram a rotina de cada área.
 */

const CURSOS = {
  engenhariaDeSoftware: { nome: 'Engenharia de Software', url: 'https://anchieta.br/graduacao/engenharia-de-software/' },
  cienciaDaComputacao: { nome: 'Ciência da Computação', url: 'https://anchieta.br/graduacao/ciencia-da-computacao/' },
  ads: { nome: 'Análise e Desenvolvimento de Sistemas', url: 'https://anchieta.br/graduacao/analise-e-desenvolvimento-de-sistemas/' },
  engenhariaBiomedica: { nome: 'Engenharia Biomédica', url: 'https://anchieta.br/graduacao/engenharia-biomedica/' },
  biomedicina: { nome: 'Biomedicina', url: 'https://anchieta.br/graduacao/biomedicina/' },
  enfermagem: { nome: 'Enfermagem', url: 'https://anchieta.br/graduacao/enfermagem/' },
  fisioterapia: { nome: 'Fisioterapia', url: 'https://anchieta.br/graduacao/fisioterapia/' },
} as const

export const opcoesAtividade = {
  prototipo: {
    titulo: 'Montar e testar um protótipo',
    descricao: 'Pegar as peças, montar algo que funcione e ver onde falha.',
    reacao: 'Mão na massa! Você gosta de ver a ideia sair do papel e de testar até dar certo.',
  },
  pessoas: {
    titulo: 'Conversar e mapear necessidades',
    descricao: 'Ouvir quem vai usar, perguntar e entender o que falta.',
    reacao: 'Boa escuta! Você começa pelas pessoas e só depois pensa na solução.',
  },
} as const

export const opcoesPortal = {
  tecnologia: {
    titulo: 'Tecnologia',
    descricao: 'Uma tarde de notebook aberto, placas e código para fazer algo funcionar.',
    reacao: 'Você entrou no laboratório: gente programando, ligando fios e testando de novo.',
    imagem: '/jogo/portal-tecnologia.webp',
    alt: 'Estudantes em uma mesa comprida com notebooks, placas Arduino e fios, durante uma oficina de eletrônica.',
  },
  saude: {
    titulo: 'Saúde',
    descricao: 'Uma tarde de avaliação, prancheta na mão e atenção total a quem está sendo atendido.',
    reacao: 'Você entrou na clínica: a equipe observa, pergunta e anota antes de decidir o cuidado.',
    imagem: '/jogo/portal-saude.webp',
    alt: 'Estudantes de fisioterapia com prancheta avaliam a cadeira de rodas de um paciente em uma sala de reabilitação.',
  },
} as const

export type Atividade = keyof typeof opcoesAtividade
export type Portal = keyof typeof opcoesPortal

/** Créditos completos das fotos dos portais (as duas foram reduzidas para 1600 px e convertidas para WebP). */
export const creditos = {
  tecnologia: {
    arquivo: 'public/jogo/portal-tecnologia.webp',
    autor: 'Mitch Altman',
    descricao: 'Arduino For Total Newbies workshop at Thomas Jefferson University. Philadelphia, PA, fevereiro de 2020.',
    fonte: 'https://commons.wikimedia.org/wiki/File:Philadelphia,_Feb-2020_(49558365088).jpg',
    licenca: 'CC BY-SA 2.0',
    licencaUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
  },
  saude: {
    arquivo: 'public/jogo/portal-saude.webp',
    autor: 'Monirb',
    descricao: 'Physical Therapist Assistant students help administer wheelchair assessments to clients (Stanbridge, 2015).',
    fonte: 'https://commons.wikimedia.org/wiki/File:PTA_003-NEW.jpg',
    licenca: 'CC BY-SA 4.0',
    licencaUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
} as const

type Curso = { nome: string; url: string; motivo: string }
type Resultado = { area: string; texto: string; cursos: Curso[] }

const RESULTADOS: Record<Portal, Record<Atividade, Resultado>> = {
  tecnologia: {
    prototipo: {
      area: 'Tecnologia que se constrói e se testa',
      texto: 'Na oficina, você quis montar e testar um protótipo. No portal, escolheu Tecnologia. Vale explorar como ideias viram soluções e como testar se elas funcionam.',
      cursos: [
        { ...CURSOS.engenhariaDeSoftware, motivo: 'Você quis testar até dar certo: o curso tem Testes, Qualidade e DevOps, com testes automatizados e entrega contínua.' },
        { ...CURSOS.cienciaDaComputacao, motivo: 'Você quis montar algo que funcione: o curso tem algoritmos e técnicas de resolução de problemas, além de inteligência artificial.' },
      ],
    },
    pessoas: {
      area: 'Tecnologia feita para quem usa',
      texto: 'Na oficina, você quis conversar e mapear necessidades. Depois, escolheu Tecnologia. Vale explorar como o que as pessoas dizem orienta o desenvolvimento de um produto.',
      cursos: [
        { ...CURSOS.ads, motivo: 'Você começou ouvindo quem vai usar: o curso tem desenvolvimento front-end com foco em usabilidade e experiência do usuário.' },
        { ...CURSOS.engenhariaDeSoftware, motivo: 'Você quis mapear o que falta: o curso trabalha requisitos e documentação e forma para integrar equipes multidisciplinares.' },
      ],
    },
  },
  saude: {
    prototipo: {
      area: 'Saúde com tecnologia na mão',
      texto: 'Na oficina, você quis montar e testar um protótipo. Depois, escolheu Saúde. Vale explorar como equipamentos e testes de laboratório podem ajudar no cuidado.',
      cursos: [
        { ...CURSOS.engenhariaBiomedica, motivo: 'Você quis montar e testar: o curso tem bioinstrumentação, eletrônica para dispositivos biomédicos e desenvolvimento de próteses.' },
        { ...CURSOS.biomedicina, motivo: 'Você gosta de testar até ter certeza: o curso tem análises clínicas, diagnóstico laboratorial e desenvolvimento de novas técnicas de laboratório.' },
      ],
    },
    pessoas: {
      area: 'Saúde que começa pela escuta',
      texto: 'Na oficina, você quis conversar e mapear necessidades. Depois, escolheu Saúde. Vale explorar rotinas em que escutar e avaliar cada pessoa ajuda a planejar o cuidado.',
      cursos: [
        { ...CURSOS.enfermagem, motivo: 'Você começou pelas pessoas: o curso trabalha cuidado humanizado, com foco em acolhimento, e educação em saúde.' },
        { ...CURSOS.fisioterapia, motivo: 'Você quis entender o que falta: o curso ensina avaliação com entrevista, testes e exame físico para montar o plano de tratamento.' },
      ],
    },
  },
}

export function resultado(atividade: Atividade, portal: Portal): Resultado {
  const r = RESULTADOS[portal][atividade]
  return { area: r.area, texto: r.texto, cursos: r.cursos.map((c) => ({ ...c })) }
}
