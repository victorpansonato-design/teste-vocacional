// Gera src/jogo/teste/cursos.gerados.json a partir do catálogo oficial (docs/pesquisa/catalogo-anchieta.json).
//
// Para cada curso, acrescenta:
//  - área do teste (as mesmas das decisões: saude, tecnologia, engenharias, negocios, direito, comunicacao,
//    educacao, humanas);
//  - código de Holland (RIASEC), 3 letras em ordem de importância, com base nas ocupações equivalentes do
//    O*NET (ex.: Registered Nurses = SIC → Enfermagem SIR, Civil Engineers = RIC, Lawyers = EIS).
// Uso: node scripts/gerar-cursos.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const PERFIS = {
  // Saúde
  'Biomedicina': ['saude', 'IRS'], 'Ciências Biológicas Bacharelado': ['saude', 'IRA'], 'Educação Física Bacharelado': ['saude', 'SRE'],
  'Enfermagem': ['saude', 'SIR'], 'Farmácia': ['saude', 'ICS'], 'Fisioterapia': ['saude', 'SRI'], 'Fonoaudiologia': ['saude', 'SIA'],
  'Medicina Veterinária': ['saude', 'IRS'], 'Nutrição': ['saude', 'ISE'], 'Odontologia': ['saude', 'IRS'], 'Terapia Ocupacional': ['saude', 'SRA'],
  'Biotecnologia': ['saude', 'IRC'], 'Estética e Cosmética': ['saude', 'SRA'], 'Oftálmica': ['saude', 'RSC'], 'Podologia': ['saude', 'SRI'],
  'Psicologia': ['humanas', 'SIA'],
  // Tecnologia e computação
  'Ciência da Computação': ['tecnologia', 'IRC'], 'Ciência de Dados e IA': ['tecnologia', 'ICR'], 'Engenharia da Computação': ['tecnologia', 'IRC'],
  'Engenharia de Software': ['tecnologia', 'ICR'], 'Engenharia em Inteligência Artificial': ['tecnologia', 'IRC'], 'Agrocomputação': ['tecnologia', 'RIC'],
  'Análise e Desenvolvimento de Sistemas': ['tecnologia', 'ICR'], 'Banco de Dados': ['tecnologia', 'CIR'], 'Big Data e Inteligência Analítica 4.0': ['tecnologia', 'ICE'],
  'Desenvolvimento Mobile': ['tecnologia', 'ICA'], 'Gestão da Tecnologia da Informação': ['tecnologia', 'ECI'],
  'Inteligência Artificial e Automação Inteligente': ['tecnologia', 'IRC'], 'Internet das Coisas (IoT)': ['tecnologia', 'RIC'],
  'Jogos Digitais': ['tecnologia', 'AIR'], 'Redes de Telecomunicações': ['tecnologia', 'RIC'], 'Segurança da Informação': ['tecnologia', 'ICR'],
  // Engenharias e arquitetura
  'Arquitetura e Urbanismo': ['engenharias', 'AIR'], 'Engenharia Biomédica': ['engenharias', 'IRS'], 'Engenharia Civil': ['engenharias', 'RIC'],
  'Engenharia Elétrica': ['engenharias', 'IRC'], 'Engenharia Mecânica': ['engenharias', 'RIC'], 'Engenharia Química': ['engenharias', 'IRC'],
  'Engenharia de Controle e Automação': ['engenharias', 'RIC'], 'Engenharia de Produção': ['engenharias', 'ICE'], 'Automação Industrial': ['engenharias', 'RIC'],
  'Energias Renováveis': ['engenharias', 'RIC'], 'Gestão da Produção Industrial': ['engenharias', 'ECR'], 'Design de Interiores': ['engenharias', 'AER'],
  // Negócios e gestão
  'Administração': ['negocios', 'ECS'], 'Ciências Contábeis': ['negocios', 'CEI'], 'Ciências Econômicas': ['negocios', 'ICE'], 'Comércio Exterior': ['negocios', 'ECI'],
  'Gestão Comercial': ['negocios', 'ESC'], 'Gestão Financeira': ['negocios', 'CEI'], 'Gestão Pública': ['negocios', 'ESC'], 'Gestão da Qualidade': ['negocios', 'CIE'],
  'Gestão de Eventos': ['negocios', 'EAS'], 'Gestão de Negócios Imobiliários': ['negocios', 'ECS'], 'Gestão de Recursos Humanos': ['negocios', 'ESC'],
  'Gestão de Turismo': ['negocios', 'ESA'], 'Logística': ['negocios', 'CER'], 'Marketing': ['negocios', 'EAC'], 'Processos Gerenciais': ['negocios', 'ECS'],
  'Social Commerce': ['negocios', 'EAC'], 'Gastronomia': ['negocios', 'RAE'],
  // Direito
  'Direito': ['direito', 'EIS'],
  // Comunicação e design
  'Publicidade e Propaganda': ['comunicacao', 'AEC'], 'Relações Públicas': ['comunicacao', 'EAS'], 'Creator e Digital Influencer': ['comunicacao', 'AES'],
  'Mídias Sociais Digitais': ['comunicacao', 'AEC'], 'Produção Multimídia': ['comunicacao', 'ARE'], 'AI Creative Design': ['comunicacao', 'AIR'],
  'Design Gráfico': ['comunicacao', 'AER'], 'Design de Animação em IA': ['comunicacao', 'ARI'],
  // Educação
  'Psicopedagogia': ['educacao', 'SIA'], 'Ciências Biológicas Licenciatura': ['educacao', 'SIA'], 'Educação Física Licenciatura': ['educacao', 'SRE'],
  'Letras Português': ['educacao', 'ASI'], 'Pedagogia Bilíngue': ['educacao', 'SAE'], 'Pedagogia': ['educacao', 'SAE'],
  // Humanas
  'Biblioteconomia': ['humanas', 'CSA'], 'Ciência Política': ['humanas', 'IEA'], 'Filosofia': ['humanas', 'IAS'],
  'Relações Internacionais': ['humanas', 'EIS'], 'Serviço Social': ['humanas', 'SEC'], 'Teologia': ['humanas', 'SAI'],
}

const catalogo = JSON.parse(readFileSync('docs/pesquisa/catalogo-anchieta.json', 'utf8'))
const faltando = catalogo.filter((c) => !PERFIS[c.nome]).map((c) => c.nome)
if (faltando.length) { console.error('Sem perfil:', faltando.join(', ')); process.exit(1) }
const sobrando = Object.keys(PERFIS).filter((n) => !catalogo.some((c) => c.nome === n))
if (sobrando.length) console.warn('Perfil sem curso no catálogo:', sobrando.join(', '))

const cursos = catalogo.map((c) => {
  const [area, codigo] = PERFIS[c.nome]
  return {
    id: c.url.replace(/\/$/, '').split('/').pop(),
    nome: c.nome,
    url: c.url,
    area,
    codigo,
    grau: c.grau,
    modalidades: c.modalidades,
    aprende: (c.aprende ?? []).slice(0, 3),
  }
})
writeFileSync('src/jogo/teste/cursos.gerados.json', JSON.stringify(cursos, null, 1) + '\n')
const porArea = {}
for (const c of cursos) porArea[c.area] = (porArea[c.area] ?? 0) + 1
console.log(`${cursos.length} cursos`, porArea)
