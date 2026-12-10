/**
 * O diagnóstico com o catálogo real da Anchieta (82 cursos): cobertura, equilíbrio e perfis típicos.
 */
import { describe, expect, it } from 'vitest'
import { CURSOS } from './cursos'
import { DECISOES } from './decisoes'
import { sugerir, type Respostas } from './diagnostico'

function respostas(ids: string[]): Respostas {
  const r: Respostas = {}
  for (const d of DECISOES) {
    const meus = d.opcoes.filter((o) => ids.includes(o.id)).map((o) => o.id)
    r[d.id] = meus.length ? meus.slice(0, d.escolhas ?? 1) : [d.opcoes[0].id]
  }
  return r
}
const topo = (ids: string[], n = 3) => sugerir(respostas(ids), CURSOS).sugestoes.slice(0, n).map((s) => s.curso.nome)

describe('catálogo real', () => {
  it('tem os cursos do site com área, código e link oficial', () => {
    expect(CURSOS.length).toBeGreaterThanOrEqual(80)
    for (const c of CURSOS) {
      expect(c.url).toMatch(/^https:\/\/anchieta\.br\/graduacao\//)
      expect(c.codigo).toMatch(/^[RIASEC]{3}$/)
    }
  })

  it.each([
    ['cuidado e saúde', ['pessoas', 'd2-ligar', 'd3-tremula', 'd4-video', 'd5-post', 'd6-cuidar', 'd7-voluntarios', 'd8-agentes', 'd9-clinica'], ['Enfermagem', 'Fisioterapia', 'Terapia Ocupacional', 'Podologia', 'Educação Física Bacharelado', 'Fonoaudiologia', 'Estética e Cosmética']],
    ['laboratório e saúde', ['prototipo', 'd2-medir', 'd3-tremula', 'd4-orcamento', 'd5-lei', 'd6-causa', 'd7-app', 'd8-manual', 'd9-laboratorio', 'd9-clinica'], ['Biomedicina', 'Farmácia', 'Odontologia', 'Medicina Veterinária', 'Biotecnologia', 'Nutrição', 'Ciências Biológicas Bacharelado']],
    ['código', ['prototipo', 'd2-grafico', 'd3-resistente', 'd4-orcamento', 'd5-permissao', 'd6-causa', 'd7-app', 'd8-manual', 'd9-tecnologia', 'd9-laboratorio'], ['Ciência da Computação', 'Engenharia de Software', 'Ciência de Dados e IA', 'Análise e Desenvolvimento de Sistemas', 'Engenharia da Computação', 'Segurança da Informação', 'Banco de Dados', 'Engenharia em Inteligência Artificial', 'Big Data e Inteligência Analítica 4.0', 'Inteligência Artificial e Automação Inteligente']],
    ['construção', ['prototipo', 'd2-medir', 'd3-resistente', 'd4-orcamento', 'd5-permissao', 'd6-cuidar', 'd7-antenas', 'd8-manual', 'd9-obra', 'd9-laboratorio'], ['Engenharia Civil', 'Engenharia Mecânica', 'Engenharia de Controle e Automação', 'Automação Industrial', 'Energias Renováveis', 'Engenharia Elétrica', 'Engenharia Química', 'Internet das Coisas (IoT)', 'Redes de Telecomunicações', 'Agrocomputação']],
    ['criação e comunicação', ['pessoas', 'd2-ligar', 'd3-bonito', 'd4-video', 'd5-post', 'd6-causa', 'd7-voluntarios', 'd8-manual', 'd9-estudio', 'd9-empresa'], ['Publicidade e Propaganda', 'Design Gráfico', 'Produção Multimídia', 'Mídias Sociais Digitais', 'Creator e Digital Influencer', 'Relações Públicas', 'AI Creative Design', 'Design de Animação em IA']],
    ['liderança e negócios', ['pessoas', 'd2-grafico', 'd3-bonito', 'd4-parcerias', 'd5-lei', 'd6-samu', 'd7-voluntarios', 'd8-agentes', 'd9-empresa'], ['Administração', 'Gestão Comercial', 'Processos Gerenciais', 'Marketing', 'Gestão de Recursos Humanos', 'Gestão Pública', 'Comércio Exterior', 'Gestão de Negócios Imobiliários', 'Gestão de Turismo', 'Gestão de Eventos', 'Social Commerce']],
    ['números e organização', ['prototipo', 'd2-grafico', 'd3-resistente', 'd4-orcamento', 'd5-lei', 'd6-samu', 'd7-voluntarios', 'd8-manual', 'd9-empresa'], ['Ciências Contábeis', 'Gestão Financeira', 'Logística', 'Gestão da Qualidade', 'Ciências Econômicas', 'Banco de Dados', 'Administração']],
    ['direito', ['pessoas', 'd2-grafico', 'd3-tremula', 'd4-parcerias', 'd5-lei', 'd6-samu', 'd7-voluntarios', 'd8-agentes', 'd9-tribunal'], ['Direito', 'Relações Internacionais']],
    ['ensinar', ['pessoas', 'd2-ligar', 'd3-tremula', 'd4-video', 'd5-post', 'd6-cuidar', 'd7-voluntarios', 'd8-aula', 'd9-sala-de-aula'], ['Pedagogia', 'Pedagogia Bilíngue', 'Psicopedagogia', 'Letras Português', 'Educação Física Licenciatura', 'Ciências Biológicas Licenciatura']],
  ])('perfil "%s" cai na família certa', (_nome, ids, familia) => {
    const sugeridos = topo(ids)
    expect(familia, sugeridos.join(' · ')).toContain(sugeridos[0])
  })

  it('quem divide o interesse entre lei e empresa vê Direito entre as sugestões', () => {
    const ids = ['pessoas', 'd2-grafico', 'd3-tremula', 'd4-parcerias', 'd5-lei', 'd6-samu', 'd7-voluntarios', 'd8-agentes', 'd9-tribunal', 'd9-empresa']
    expect(topo(ids, 5)).toContain('Direito')
  })

  it('fuzz: quase todo curso aparece para alguém e nenhum domina', () => {
    let semente = 11
    const aleatorio = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
    const aparece = new Map<string, number>()
    const primeiro = new Map<string, number>()
    const N = 6000
    for (let i = 0; i < N; i++) {
      const r: Respostas = Object.fromEntries(DECISOES.map((d) => [d.id, [...d.opcoes].sort(() => aleatorio() - 0.5).slice(0, d.escolhas ?? 1).map((o) => o.id)]))
      const { sugestoes } = sugerir(r, CURSOS)
      primeiro.set(sugestoes[0].curso.id, (primeiro.get(sugestoes[0].curso.id) ?? 0) + 1)
      for (const s of sugestoes) aparece.set(s.curso.id, (aparece.get(s.curso.id) ?? 0) + 1)
    }
    const alcancados = CURSOS.filter((c) => aparece.has(c.id)).length
    expect(alcancados / CURSOS.length).toBeGreaterThan(0.85)
    for (const [id, n] of primeiro) expect(n / N, id).toBeLessThan(0.15)

  }, 30000)
})
