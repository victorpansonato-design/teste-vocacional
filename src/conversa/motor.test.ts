/**
 * Conversas simuladas do começo ao fim, para os dois guias e os dois modos.
 * Em cada fala verificamos: existe áudio gravado com o MESMO texto (ou é dinâmica e válida para o servidor),
 * não há duas perguntas seguidas sem a vez da pessoa, e a conversa sempre termina.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { Motor, type Canal, type Dados, type Entrada, type Espera, type Fala } from './motor'
import { GUIAS, listarFalas, type GuiaId } from './roteiro'
import { validarFalaDinamica } from './validar-fala'

type Manifest = Record<string, { texto: string }>
const manifest = (g: GuiaId): Manifest => JSON.parse(readFileSync(path.join(__dirname, '../../public/audio', g, 'manifest.json'), 'utf8'))
const MANIFESTS = { theo: manifest('theo'), nina: manifest('nina') }

const T = (texto: string): Entrada => ({ tipo: 'texto', texto, via: 'teclado' })
const V = (texto: string): Entrada => ({ tipo: 'texto', texto, via: 'voz' })
const O = (valor: string, rotulo = valor): Entrada => ({ tipo: 'opcao', valor, rotulo })
const SILENCIO: Entrada = { tipo: 'silencio' }

/** Gerador pseudoaleatório com semente: cada cenário sai igual em toda execução. */
function semente(s: number) {
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
}

type Evento = { tipo: 'fala'; fala: Fala } | { tipo: 'espera'; espera: Espera } | { tipo: 'mostrar'; o: string }

type Respondedor = Entrada[] | ((espera: Espera, n: number) => Entrada)

async function conversar(guia: GuiaId, modo: 'voz' | 'texto', respostas: Respondedor, opts: { inicial?: Dados; seed?: number } = {}) {
  const log: Evento[] = []
  let i = 0
  const canal: Canal = {
    falar: async (fala) => { log.push({ tipo: 'fala', fala }) },
    esperar: async (espera) => {
      log.push({ tipo: 'espera', espera })
      if (typeof respostas === 'function') {
        if (i > 400) throw new Error('conversa não termina (400 turnos)')
        return respostas(espera, i++)
      }
      if (i >= respostas.length) throw new Error(`respostas acabaram esperando "${espera.campo}"; últimas falas: ${log.filter((e) => e.tipo === 'fala').slice(-3).map((e) => (e as { fala: Fala }).fala.texto).join(' | ')}`)
      return respostas[i++]
    },
    mostrar: (o) => { log.push({ tipo: 'mostrar', o }) },
    trocarModo: () => {},
  }
  const m = new Motor(guia, canal, modo, opts.inicial ?? {}, () => {}, semente(opts.seed ?? 7))
  const dados = await m.rodar(!!opts.inicial && Object.keys(opts.inicial).length > 0)
  if (Array.isArray(respostas)) expect(i, 'todas as respostas foram usadas').toBe(respostas.length)
  verificarFalas(guia, modo, log)
  return { dados, log, falas: log.filter((e) => e.tipo === 'fala').map((e) => (e as { fala: Fala }).fala) }
}

function verificarFalas(guia: GuiaId, modo: 'voz' | 'texto', log: Evento[]) {
  let perguntasSeguidas = 0
  for (const ev of log) {
    if (ev.tipo === 'espera') { perguntasSeguidas = 0; continue }
    if (ev.tipo !== 'fala') continue
    const f = ev.fala
    expect(f.guia).toBe(guia)
    expect(f.texto, 'fala sem variável não preenchida').not.toMatch(/\{\w+\}|undefined/)
    if (f.dinamica) {
      expect(validarFalaDinamica(f.texto), `fala dinâmica recusada pelo servidor: "${f.texto}"`).toBe(true)
    } else {
      const item = MANIFESTS[guia][`${f.chave}.${f.indice}`]
      expect(item?.texto, `sem áudio gravado (${guia}) para ${f.chave}.${f.indice}`).toBe(f.texto)
    }
    if (f.texto.trim().endsWith('?')) {
      perguntasSeguidas++
      expect(perguntasSeguidas, `duas perguntas seguidas: "${f.texto}"`).toBeLessThan(2)
    }
  }
  void modo
}

const FELIZ_TEXTO = [
  T('Ana Clara Souza'), T('12/03/2008'), O('em_cursando', 'Cursando o ensino médio'), T('Jundiaí'),
  T('(11) 98765-4321'), T('ana@gmail.com'), O('sim', 'Pode sim'), O('sim', 'Tudo certo'), O('sim', 'Bora!'),
]

describe.each(Object.keys(GUIAS) as GuiaId[])('guia %s', (guia) => {
  it('fluxo feliz por texto', async () => {
    const { dados, log } = await conversar(guia, 'texto', FELIZ_TEXTO)
    expect(dados).toMatchObject({
      nome: 'Ana', nomeCompleto: 'Ana Clara Souza', nascimento: '2008-03-12', escolaridade: 'em_cursando',
      cidade: 'Jundiaí', telefone: '(11) 98765-4321', email: 'ana@gmail.com', consentimento: { aceito: true },
    })
    expect(log.filter((e) => e.tipo === 'mostrar').map((e) => (e as { o: string }).o)).toEqual(['resumo'])
  })

  it('fluxo feliz por voz, com confirmação do nome', async () => {
    const { dados } = await conversar(guia, 'voz', [
      V('meu nome é João Pedro da Silva'), V('sim'), V('5 de maio de 2007'), V('terminei o ensino médio'), V('moro em Várzea'),
      V('11 9 8765 4321'), T('joao.pedro@gmail.com'), V('pode sim'), V('tá tudo certo'), V('bora'),
    ])
    expect(dados).toMatchObject({ nomeCompleto: 'João Pedro da Silva', cidade: 'Várzea Paulista', escolaridade: 'em_completo', telefone: '(11) 98765-4321' })
  })

  it('só o primeiro nome, depois o sobrenome (e quem repete o nome inteiro)', async () => {
    const a = await conversar(guia, 'texto', [T('Lucas'), T('Andrade'), ...FELIZ_TEXTO.slice(1)])
    expect(a.dados.nomeCompleto).toBe('Lucas Andrade')
    const b = await conversar(guia, 'texto', [T('Lucas'), T('Lucas Andrade'), ...FELIZ_TEXTO.slice(1)])
    expect(b.dados.nomeCompleto).toBe('Lucas Andrade')
  })

  it('nome errado no reconhecimento de voz: corrige e confirma de novo', async () => {
    const { dados } = await conversar(guia, 'voz', [
      V('Ana Cara Sousa'), V('não'), V('Ana Clara Souza'), V('isso'), ...FELIZ_TEXTO.slice(1),
    ])
    expect(dados.nomeCompleto).toBe('Ana Clara Souza')
  })

  it('respostas inválidas, data improvável, perguntas paralelas e silêncio', async () => {
    const { dados, falas } = await conversar(guia, 'voz', [
      SILENCIO, SILENCIO, V('quanto custa a faculdade?'), V('sim'), T('Bruna Lima'), V('isso'),
      V('ontem'), V('01/01/2024'), V('vinte e cinco de dezembro de dois mil e sete'),
      V('sei lá'), V('quem é você?'), O('tecnico', 'Fazendo ou fiz técnico'),
      V('perto daqui'), V('é de graça?'), V('Itupeva'),
      V('987654321'), V('não quero passar'), T('19 99999-0000'),
      T('bruna@gmial.com'), O('sim', 'Isso, corrige'),
      O('sim'), O('sim'), O('sim'),
    ])
    expect(dados).toMatchObject({ nomeCompleto: 'Bruna Lima', nascimento: '2007-12-25', escolaridade: 'tecnico', cidade: 'Itupeva', telefone: '(19) 99999-0000', email: 'bruna@gmail.com' })
    const chaves = falas.map((f) => f.chave)
    expect(chaves).toContain('global.silencio.1')
    expect(chaves).toContain('global.silencio.2')
    expect(chaves).toContain('global.preco')
    expect(chaves).toContain('nascimento.improvavel')
    expect(chaves).toContain('email.sugestao')
    // data improvável: não leva bronca dupla
    const iImprov = chaves.indexOf('nascimento.improvavel')
    expect(chaves[iImprov + 1]).not.toBe('nascimento.invalido')
  })

  it('e-mail que parece despedida continua sendo e-mail', async () => {
    const { dados } = await conversar(guia, 'texto', [...FELIZ_TEXTO.slice(0, 5), T('tchau@gmail.com'), ...FELIZ_TEXTO.slice(6)])
    expect(dados.email).toBe('tchau@gmail.com')
  })

  it('consentimento: termos, duas recusas e depois aceita', async () => {
    const { dados, falas, log } = await conversar(guia, 'texto', [
      ...FELIZ_TEXTO.slice(0, 6), O('termos', 'Ler os termos'), T('não'), T('não'), O('sim', 'Autorizar'), O('sim'), O('sim'),
    ])
    expect(dados.consentimento?.aceito).toBe(true)
    const chaves = falas.map((f) => f.chave)
    expect(chaves).toContain('consentimento.termos')
    expect(chaves).toContain('consentimento.nao')
    expect(chaves).toContain('consentimento.recusa_final')
    expect(log.filter((e) => e.tipo === 'mostrar' && e.o === 'termos')).toHaveLength(1)
  })

  it('resumo: corrige pelo botão e pela voz ("o e-mail tá errado")', async () => {
    const { dados } = await conversar(guia, 'voz', [
      T('Ana Clara Souza'), V('12/03/2008'), O('em_cursando'), V('Jundiaí'), V('11 98765-4321'), T('ana@gmail.com'), V('autorizo'),
      O('nao', 'Corrigir algo'), O('cidade', 'Cidade'), V('Louveira'),
      V('o e-mail tá errado'), T('ana.clara@gmail.com'),
      V('tudo certo'), V('partiu'),
    ])
    expect(dados).toMatchObject({ cidade: 'Louveira', email: 'ana.clara@gmail.com' })
  })

  it('quer digitar no meio da voz; pede para repetir; se despede e volta', async () => {
    const { dados, falas } = await conversar(guia, 'voz', [
      V('quero digitar'), T('Ana Clara Souza'), T('repete'), T('12/03/2008'), T('vou sair'), O('em_cursando'),
      ...FELIZ_TEXTO.slice(3),
    ])
    expect(dados.nomeCompleto).toBe('Ana Clara Souza')
    const chaves = falas.map((f) => f.chave)
    expect(chaves).toContain('global.modo_texto')
    expect(chaves).toContain('global.repetir')
    expect(chaves).toContain('global.pausar')
  })

  it('transição: ainda não, depois bora', async () => {
    const { falas } = await conversar(guia, 'texto', [...FELIZ_TEXTO.slice(0, 8), T('ainda não'), O('sim', 'Bora!')])
    expect(falas.map((f) => f.chave)).toContain('transicao.ainda_nao')
  })

  it('retomada: pula o que já foi respondido', async () => {
    const { falas } = await conversar(guia, 'texto', [T('Itu'), ...FELIZ_TEXTO.slice(4)], {
      inicial: { nome: 'Ana', nomeCompleto: 'Ana Clara Souza', nascimento: '2008-03-12', idade: 18, escolaridade: 'em_cursando' },
    })
    expect(falas[0].chave).toBe('global.retorno')
    expect(falas.map((f) => f.chave)).not.toContain('nome.pergunta')
  })

  it('todas as perguntas paralelas, em todas as etapas, voltam ao ponto', async () => {
    const paralelas = ['quem é você?', 'você é um robô?', 'quanto custa?', 'quais cursos vocês têm?', 'vai demorar muito?',
      'pra que você quer meus dados?', 'não quero falar', 'que chato', 'como funciona?', 'kkkkk', 'você é muito legal', 'idiota', 'repete']
    for (const [n, p] of paralelas.entries()) {
      const resp = FELIZ_TEXTO.flatMap((r, i) => (i === n % FELIZ_TEXTO.length ? [T(p), r] : [r]))
      await conversar(guia, 'texto', resp, { seed: n + 1 })
    }
  })

  // Fuzz: muitas conversas em que a pessoa responde o que foi pedido, mas no meio solta lixo, perguntas,
  // silêncio, cliques atrasados em botões antigos e trocas de ideia.
  it('fuzz: 400 conversas aleatórias sempre terminam bem', async () => {
    const lixo = [SILENCIO, T('sei lá'), V('hmm'), T('asdf'), V('o quê?'), T('123'), V('sim'), V('não'), T('?'), V('pode ser'),
      T('quanto custa'), V('quero digitar'), T('ok'), V('eu não sei'), T('Jundiaí'), T('@'), V('tchau'), O('sim', 'Bora!'),
      O('nome', 'Nome'), O('nao', 'Corrigir'), O('termos', 'Ler os termos'), V('o nome tá errado'), T('você é um robô?'), V('ainda não')]
    const certa = (e: Espera): Entrada => {
      switch (e.campo) {
        case 'nome': return e.placeholder === 'Seu sobrenome' ? T('Souza') : T('Ana Clara Souza')
        case 'confirmar': return O('sim', e.opcoes?.[0].rotulo)
        case 'nascimento': return T('12/03/2008')
        case 'escolaridade': return O('em_cursando', 'Cursando o ensino médio')
        case 'cidade': return T('Jundiaí')
        case 'telefone': return T('11 98765-4321')
        case 'email': return T('ana@gmail.com')
        case 'consentimento': return O('sim', 'Pode sim')
        case 'resumo': return e.opcoes?.some((o) => o.valor === 'nome') ? O('nome', 'Nome') : O('sim', 'Tudo certo')
        case 'comecar': return O('sim', 'Bora!')
      }
    }
    for (let s = 1; s <= 400; s++) {
      const r = semente(s * 97)
      const chanceLixo = 0.15 + (s % 5) * 0.1
      const { dados } = await conversar(s % 2 ? 'theo' : 'nina', s % 3 ? 'voz' : 'texto', (e) => (r() < chanceLixo ? lixo[Math.floor(r() * lixo.length)] : certa(e)), { seed: s })
        .catch((err) => { throw new Error(`semente ${s}: ${(err as Error).message}`) })
      expect(dados.consentimento?.aceito, `semente ${s}`).toBe(true)
      expect(dados.email, `semente ${s}`).toBeTruthy()
      expect(dados.nomeCompleto, `semente ${s}`).toMatch(/^Ana Clara Souza$|Souza$/)
    }
  }, 120_000)
})

describe('roteiro', () => {
  it.each(Object.keys(GUIAS) as GuiaId[])('toda fala fixa do guia %s tem áudio gravado com o mesmo texto', (guia) => {
    const faltando = listarFalas(guia).filter((f) => !f.dinamica && MANIFESTS[guia][`${f.chave}.${f.indice}`]?.texto !== f.texto)
    expect(faltando.map((f) => `${f.chave}.${f.indice}: ${f.texto}`)).toEqual([])
  })
  it('regras de escrita: sem duração, sem emoji, sem gênero para quem responde', () => {
    for (const guia of Object.keys(GUIAS) as GuiaId[]) for (const f of listarFalas(guia)) {
      expect(f.texto, f.chave).not.toMatch(/\bminutos?\b|\bsegundos\b|\bhoras\b|\bdemora\b|rapidinho/i)
      expect(f.texto, f.chave).not.toMatch(/\p{Extended_Pictographic}/u)
      expect(f.texto, f.chave).not.toMatch(/\b(bem-vind[oa]|formad[oa]|adiantad[oa]|o protagonista|a protagonista|pront[oa] pra|cansad[oa])\b/i)
      expect(f.texto.length, f.chave).toBeLessThanOrEqual(220)
    }
  })
  it('nina fala no feminino e theo no masculino', () => {
    for (const f of listarFalas('nina')) expect(f.texto, f.chave).not.toMatch(/\bobrigado\b|\bum guia\b|\bo guia\b/i)
    for (const f of listarFalas('theo')) expect(f.texto, f.chave).not.toMatch(/\bobrigada\b|\buma guia\b|\ba guia\b/i)
  })
})
