/**
 * Garimpo de respostas reais: o que a pessoa digita e o que o reconhecimento de voz devolve
 * (Chrome/Android escrevem números com dígitos; o iPhone às vezes por extenso; ninguém usa pontuação certinha).
 */
import { describe, expect, it } from 'vitest'
import {
  extrairCidade, extrairData, extrairEmail, extrairEscolaridade, extrairNome, extrairTelefone, intencaoGlobal, simOuNao,
} from './entender'

const HOJE = new Date(2026, 11, 8)

describe('nome', () => {
  it.each([
    ['Ana Clara Souza', 'Ana Clara Souza', true],
    ['ana clara souza', 'Ana Clara Souza', true],
    ['Meu nome é João Pedro da Silva.', 'João Pedro da Silva', true],
    ['meu nome é joão pedro da silva', 'João Pedro da Silva', true],
    ['É Lucas Andrade', 'Lucas Andrade', true],
    ['Eu sou o Lucas Andrade', 'Lucas Andrade', true],
    ['me chamo Maria Eduarda', 'Maria Eduarda', true],
    ['Oi, meu nome é Bruna Lima', 'Bruna Lima', true],
    ['Lucas', 'Lucas', false],
    ['lucas.', 'Lucas', false],
    ["Gabriel D'Ávila", "Gabriel D'Ávila", true],
    ['Ana-Luísa Prado', 'Ana-Luísa Prado', true],
    ['Pode me chamar de Rafa Souza', 'Rafa Souza', true],
    ['meu nome é Lucas e meu sobrenome é Silva', 'Lucas Silva', true],
    ['Lucas Silva Santos  ', 'Lucas Silva Santos', true],
    ['  MARIA   SOUZA ', 'Maria Souza', true],
  ])('%s', (entrada, completo, temSobrenome) => {
    const r = extrairNome(entrada)
    expect(r?.completo).toBe(completo)
    expect(r?.temSobrenome).toBe(temSobrenome)
  })
  it.each(['', 'sim', 'não', 'ok', 'Lucas123', 'lucas@gmail.com', 'a', 'não sei', 'tudo bem', 'qual o seu nome', 'pode ser', 'sei lá', 'nenhum'])(
    'rejeita "%s"', (entrada) => expect(extrairNome(entrada)).toBeNull(),
  )
})

describe('data de nascimento', () => {
  it.each([
    ['12/03/2008', '2008-03-12'],
    ['12/3/08', '2008-03-12'],
    ['12.03.2008', '2008-03-12'],
    ['12-03-2008', '2008-03-12'],
    ['12032008', '2008-03-12'],
    ['12 de março de 2008', '2008-03-12'],
    ['12 de marco de 2008', '2008-03-12'],
    ['nasci em 12 de março de 2008', '2008-03-12'],
    ['Nasci no dia 12 de março de 2008.', '2008-03-12'],
    ['dia 5 de maio de 2007', '2007-05-05'],
    ['doze de março de dois mil e oito', '2008-03-12'],
    ['primeiro de abril de 2009', '2009-04-01'],
    ['1º de abril de 2009', '2009-04-01'],
    ['1° de abril de 2009', '2009-04-01'],
    ['31 de dezembro de 1999', '1999-12-31'],
    ['vinte e cinco de dezembro de mil novecentos e noventa e nove', '1999-12-25'],
    ['12 do 3 de 2008', '2008-03-12'],
    ['12 3 2008', '2008-03-12'],
    ['Eu nasci em 2008, 12 de março', '2008-03-12'],
    ['12 de março de 08', '2008-03-12'],
    ['5 de Maio de 2007', '2007-05-05'],
  ])('%s', (entrada, iso) => expect(extrairData(entrada, HOJE)?.iso).toBe(iso))

  it.each(['31/02/2008', '2008', 'março', 'amanhã', '12/13/2008', 'sim', '00/00/0000', '12 de março'])('rejeita "%s"', (e) => expect(extrairData(e, HOJE)).toBeNull())

  it('idade e plausibilidade', () => {
    expect(extrairData('08/12/2008', HOJE)).toMatchObject({ idade: 18, plausivel: true })
    expect(extrairData('09/12/2008', HOJE)).toMatchObject({ idade: 17 })
    expect(extrairData('01/01/2024', HOJE)?.plausivel).toBe(false)
    expect(extrairData('01/01/1900', HOJE)?.plausivel).toBe(false)
    expect(extrairData('01/01/2030', HOJE)?.plausivel).toBe(false)
  })
})

describe('escolaridade', () => {
  it.each([
    ['Cursando o ensino médio', 'em_cursando'],
    ['to no terceiro ano', 'em_cursando'],
    ['estou no 3º ano do ensino médio', 'em_cursando'],
    ['3° ano', 'em_cursando'],
    ['segundo ano do médio', 'em_cursando'],
    ['terminei o ensino médio', 'em_completo'],
    ['já terminei o colegial', 'em_completo'],
    ['ensino médio completo', 'em_completo'],
    ['me formei no ensino médio ano passado', 'em_completo'],
    ['faço cursinho', 'em_completo'],
    ['tô fazendo técnico na Etec', 'tecnico'],
    ['fiz técnico em informática', 'tecnico'],
    ['tô na faculdade', 'sup_cursando'],
    ['faço faculdade de direito', 'sup_cursando'],
    ['estou cursando administração na faculdade', 'sup_cursando'],
    ['já me formei na faculdade', 'sup_completo'],
    ['sou formado em administração', 'sup_completo'],
    ['tenho ensino superior completo', 'sup_completo'],
    ['tenho pós-graduação', 'sup_completo'],
    ['tô no nono ano', 'fundamental'],
    ['ensino fundamental', 'fundamental'],
    ['parei de estudar', 'em_incompleto'],
    ['parei no segundo ano do ensino médio', 'em_incompleto'],
    ['ensino médio incompleto', 'em_incompleto'],
    ['faço EJA', 'em_cursando'],
    ['faço supletivo', 'em_cursando'],
  ])('%s', (e, v) => expect(extrairEscolaridade(e)).toBe(v))
  it.each(['sim', 'sei lá', 'Jundiaí'])('rejeita "%s"', (e) => expect(extrairEscolaridade(e)).toBeNull())
})

describe('cidade', () => {
  it.each([
    ['Jundiaí', 'Jundiaí', 'jundiai'],
    ['jundiai', 'Jundiaí', 'jundiai'],
    ['moro em Jundiaí', 'Jundiaí', 'jundiai'],
    ['Eu moro em Jundiaí.', 'Jundiaí', 'jundiai'],
    ['Jundiaí SP', 'Jundiaí', 'jundiai'],
    ['Jundiaí, São Paulo', 'Jundiaí', 'jundiai'],
    ['Jundiaí - SP', 'Jundiaí', 'jundiai'],
    ['aqui em Jundiaí mesmo', 'Jundiaí', 'jundiai'],
    ['Várzea Paulista', 'Várzea Paulista', 'regiao'],
    ['sou de Várzea', 'Várzea Paulista', 'regiao'],
    ['Campo Limpo', 'Campo Limpo Paulista', 'regiao'],
    ['cabreuva', 'Cabreúva', 'regiao'],
    ['Itupeva', 'Itupeva', 'regiao'],
    ['Louveira', 'Louveira', 'regiao'],
    ['São Paulo', 'São Paulo', 'outra'],
    ['moro na capital, São Paulo', 'São Paulo', 'outra'],
    ['Sampa', 'São Paulo', 'outra'],
    ['Belo Horizonte', 'Belo Horizonte', 'outra'],
    ['moro em Ribeirão Preto', 'Ribeirão Preto', 'outra'],
  ])('%s', (e, nome, relacao) => expect(extrairCidade(e)).toEqual({ nome, relacao }))
  it.each(['', 'sim', 'não', 'não sei', 'sei lá', '13201-000', 'ok', 'tudo bem', 'perto daqui', 'aqui'])('rejeita "%s"', (e) => expect(extrairCidade(e)).toBeNull())
})

describe('telefone', () => {
  it.each([
    ['11987654321', '(11) 98765-4321'],
    ['(11) 98765-4321', '(11) 98765-4321'],
    ['11 98765-4321', '(11) 98765-4321'],
    ['11 9 8765 4321', '(11) 98765-4321'],
    ['+55 11 98765-4321', '(11) 98765-4321'],
    ['5511987654321', '(11) 98765-4321'],
    ['011 98765-4321', '(11) 98765-4321'],
    ['meu número é 11 98765 4321', '(11) 98765-4321'],
    ['onze nove oito sete seis cinco quatro três dois um', '(11) 98765-4321'],
    ['onze nove oito sete seis cinco quatro tres dois um', '(11) 98765-4321'],
    ['1145678901', '(11) 4567-8901'],
    ['19 99999-0000', '(19) 99999-0000'],
    ['meia meia nove nove nove nove nove zero zero zero zero', '(66) 99999-0000'],
  ])('%s', (e, f) => expect(extrairTelefone(e)?.formatado).toBe(f))
  it.each(['98765-4321', '123', '00 98765-4321', 'sim', '1198765432123'])('rejeita "%s"', (e) => expect(extrairTelefone(e)).toBeNull())
})

describe('e-mail', () => {
  it.each([
    ['ana@gmail.com', 'ana@gmail.com'],
    ['Ana.Souza@Gmail.com', 'ana.souza@gmail.com'],
    ['  ana@gmail.com  ', 'ana@gmail.com'],
    ['ana arroba gmail ponto com', 'ana@gmail.com'],
    ['ana ponto souza arroba hotmail ponto com', 'ana.souza@hotmail.com'],
    ['joão@gmail.com', 'joao@gmail.com'],
    ['meu e-mail é ana@gmail.com', 'ana@gmail.com'],
    ['é ana@gmail.com', 'ana@gmail.com'],
    ['ana_souza@outlook.com', 'ana_souza@outlook.com'],
    ['ana underline souza arroba outlook ponto com', 'ana_souza@outlook.com'],
    ['ana@anchieta.br', 'ana@anchieta.br'],
    ['ana@gmail.com.', 'ana@gmail.com'],
  ])('%s', (e, email) => expect(extrairEmail(e)?.email).toBe(email))
  it('sugere domínio quando parece erro de digitação', () => {
    expect(extrairEmail('ana@gmial.com')?.sugestao).toBe('ana@gmail.com')
    expect(extrairEmail('ana@hotmal.com')?.sugestao).toBe('ana@hotmail.com')
    expect(extrairEmail('ana@gmail.con')?.sugestao).toBe('ana@gmail.com')
    expect(extrairEmail('ana@gmail.com')?.sugestao).toBeUndefined()
    expect(extrairEmail('ana@anchieta.br')?.sugestao).toBeUndefined()
  })
  it.each(['ana', 'ana@', 'ana@gmail', '@gmail.com', 'ana gmail com', 'sim'])('rejeita "%s"', (e) => expect(extrairEmail(e)).toBeNull())
})

describe('sim ou não', () => {
  it.each([
    ['sim', 'sim'], ['Sim!', 'sim'], ['isso', 'sim'], ['isso mesmo', 'sim'], ['pode', 'sim'], ['pode sim', 'sim'], ['claro', 'sim'],
    ['autorizo', 'sim'], ['bora', 'sim'], ['tá certo', 'sim'], ['ta certo', 'sim'], ['uhum', 'sim'], ['com certeza', 'sim'],
    ['sem problema', 'sim'], ['tudo certo', 'sim'], ['correto', 'sim'], ['exato', 'sim'], ['positivo', 'sim'], ['vamos', 'sim'], ['ok', 'sim'],
    ['não', 'nao'], ['nao', 'nao'], ['não está certo', 'nao'], ['tá errado', 'nao'], ['errado', 'nao'], ['negativo', 'nao'], ['nem', 'nao'],
    ['não autorizo', 'nao'], ['agora não', 'nao'], ['ainda não', 'nao'],
  ])('%s', (e, v) => expect(simOuNao(e)).toBe(v))
  it.each(['talvez', 'Jundiaí', 'sei lá'])('indefinido "%s"', (e) => expect(simOuNao(e)).toBeNull())
})

describe('intenções globais', () => {
  it.each([
    ['quero digitar', 'modo_texto'],
    ['prefiro escrever', 'modo_texto'],
    ['quanto custa a faculdade?', 'preco'],
    ['é de graça?', 'preco'],
    ['tem bolsa?', 'preco'],
    ['quem é você?', 'quem_e_voce'],
    ['você é um robô?', 'e_robo'],
    ['vc é uma IA', 'e_robo'],
    ['quais cursos vocês têm?', 'cursos'],
    ['vai demorar muito?', 'quanto_tempo'],
    ['pra que você quer meus dados?', 'por_que_dados'],
    ['é seguro?', 'por_que_dados'],
    ['não quero falar', 'nao_quero_informar'],
    ['prefiro não informar', 'nao_quero_informar'],
    ['que chato', 'cansado'],
    ['como funciona isso?', 'ajuda'],
    ['ajuda', 'ajuda'],
    ['vou sair', 'pausar'],
    ['kkkkk', 'zoeira'],
    ['você é muito legal', 'elogio'],
    ['vai tomar no cu', 'ofensa'],
  ])('%s', (e, i) => expect(intencaoGlobal(e)).toBe(i))
  // respostas normais não podem ser confundidas com perguntas paralelas
  it.each([
    'Ana Clara Souza', 'Jundiaí', '12 de março de 2008', 'terminei o ensino médio', '11 98765-4321', 'ana@gmail.com', 'sim', 'não',
    'Valéria Souza', 'Paula Preço', 'Pedro Valor', 'Mariana Graça', 'Tchaikovsky Lima', 'sou de Itu',
  ])('não confunde "%s"', (e) => expect(intencaoGlobal(e)).toBeNull())
})

describe('sobrenome', () => {
  it.each([['Silva', 'Silva'], ['meu sobrenome é Silva', 'Silva'], ['sobrenome Souza Lima', 'Souza Lima'], ['é da Silva', 'Da Silva']])('%s', (e, v) => expect(extrairNome(e)?.completo).toBe(v))
})
