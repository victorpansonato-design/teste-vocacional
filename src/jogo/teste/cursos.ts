/**
 * Cursos de graduação da Anchieta usados no diagnóstico.
 *
 * Gerado de docs/pesquisa/catalogo-anchieta.json (páginas oficiais) por scripts/gerar-cursos.mjs, que
 * acrescenta a área e o código de Holland (RIASEC) de cada curso. Enquanto o catálogo completo não foi
 * conferido, vale a lista inicial abaixo (os 7 cursos já usados no protótipo, conferidos em 09/12/2026).
 */
import gerados from './cursos.gerados.json'
import type { Curso } from './diagnostico'

const INICIAIS: Curso[] = [
  { id: 'engenharia-de-software', nome: 'Engenharia de Software', url: 'https://anchieta.br/graduacao/engenharia-de-software/', area: 'tecnologia', codigo: 'IRC', aprende: ['Testes, qualidade e DevOps, com testes automatizados e entrega contínua', 'Requisitos e documentação para integrar equipes multidisciplinares'] },
  { id: 'ciencia-da-computacao', nome: 'Ciência da Computação', url: 'https://anchieta.br/graduacao/ciencia-da-computacao/', area: 'tecnologia', codigo: 'IRC', aprende: ['Algoritmos e técnicas de resolução de problemas', 'Inteligência artificial'] },
  { id: 'analise-e-desenvolvimento-de-sistemas', nome: 'Análise e Desenvolvimento de Sistemas', url: 'https://anchieta.br/graduacao/analise-e-desenvolvimento-de-sistemas/', area: 'tecnologia', codigo: 'ICR', aprende: ['Desenvolvimento front-end com foco em usabilidade e experiência do usuário'] },
  { id: 'engenharia-biomedica', nome: 'Engenharia Biomédica', url: 'https://anchieta.br/graduacao/engenharia-biomedica/', area: 'engenharias', codigo: 'RIS', aprende: ['Bioinstrumentação e eletrônica para dispositivos biomédicos', 'Desenvolvimento de próteses'] },
  { id: 'biomedicina', nome: 'Biomedicina', url: 'https://anchieta.br/graduacao/biomedicina/', area: 'saude', codigo: 'IRS', aprende: ['Análises clínicas e diagnóstico laboratorial', 'Desenvolvimento de novas técnicas de laboratório'] },
  { id: 'enfermagem', nome: 'Enfermagem', url: 'https://anchieta.br/graduacao/enfermagem/', area: 'saude', codigo: 'SIR', aprende: ['Cuidado humanizado, com foco em acolhimento', 'Educação em saúde'] },
  { id: 'fisioterapia', nome: 'Fisioterapia', url: 'https://anchieta.br/graduacao/fisioterapia/', area: 'saude', codigo: 'SRI', aprende: ['Avaliação com entrevista, testes e exame físico para montar o plano de tratamento'] },
]

export const CURSOS: Curso[] = (gerados as Curso[]).length ? (gerados as Curso[]) : INICIAIS
