/**
 * Interpretação das respostas (faladas ou digitadas) em português do Brasil.
 * Tudo local, sem IA: regras previsíveis para o guia nunca "viajar".
 * Cobertura em entender.test.ts (o que as pessoas digitam e o que o reconhecimento de voz devolve).
 */

export const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[º°ª]/g, '')
    .replace(/[“”"!?¿¡]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Tira pontuação solta do fim ("Jundiaí." → "Jundiaí"). */
const semPontuacaoFinal = (s: string) => s.trim().replace(/[\s.,;:!?…]+$/g, '').trim()

// ───────────────────────── intenções globais ─────────────────────────

export type IntencaoGlobal =
  | 'quem_e_voce'
  | 'e_robo'
  | 'preco'
  | 'cursos'
  | 'quanto_tempo'
  | 'por_que_dados'
  | 'nao_quero_informar'
  | 'ofensa'
  | 'elogio'
  | 'cansado'
  | 'ajuda'
  | 'pausar'
  | 'modo_texto'
  | 'repetir'
  | 'zoeira'

// Atenção a falsos positivos: "Paula Preço" é nome, não pergunta. Por isso as regras exigem contexto.
const REGRAS_GLOBAIS: [IntencaoGlobal, RegExp][] = [
  ['modo_texto', /\b(quero|prefiro|vou|posso|deixa eu) (digitar|escrever)\b|\bmodo texto\b|\bpor (texto|escrito)\b/],
  ['repetir', /^(o que|oque|que|hein|como|como e|perdao|desculpa|repete|repita|pode repetir|nao ouvi|nao escutei|fala de novo)$|\b(repete|repita|pode repetir|fala de novo|nao (ouvi|escutei|entendi) (o que|a pergunta))\b/],
  ['pausar', /\b(quero (parar|sair)|vou sair|depois eu (volto|termino|continuo)|tchau|pausar|para(r)? tudo|vou ter que sair)\b/],
  ['e_robo', /\b(voce|vc|ce) (e|eh|ta|sao) (um |uma )?(robo|ia|bot|inteligencia artificial|real|humano|humana|pessoa|gente de verdade)\b|\b(e|eh) (um |uma )?(robo|bot|ia)\b/],
  ['quem_e_voce', /\b(quem (e|eh) (voce|vc)|quem ta falando|como (voce|vc) se chama|qual (e )?o seu nome)\b/],
  ['preco', /\b(quanto custa|quanto (e|eh|fica|sai) a (mensalidade|faculdade)|mensalidades?|qual (e )?o (preco|valor)|(preco|valor) d[aoe] (faculdade|curso|mensalidade)|bolsas?|desconto|financiamento|fies|prouni|e pago|tem que pagar|e de graca|de graca|gratis|gratuito)\b/],
  ['cursos', /\b((quais|que) cursos|tem (o )?curso de|cursos? (voces )?tem|quais (sao )?os cursos)\b/],
  ['quanto_tempo', /\b(quanto tempo|vai demorar|demora muito|e longo|falta muito|ainda falta)\b/],
  ['por_que_dados', /\b((pra|para) (que|q) (voce |vc )?(quer|precisa|serve)|por ?que (voce |vc )?(precisa|quer)|vai fazer com (meus|os) dados|e seguro|meus dados)\b/],
  ['nao_quero_informar', /\b(nao (quero|vou|posso) (falar|dizer|informar|passar|dar)|prefiro nao (falar|dizer|informar|passar)|prefiro nao$|nao e da sua conta|nao te interessa)\b/],
  ['cansado', /\b(cansei|que chato|ta chato|tedio|ta demorando|ta longo|preguica)\b/],
  ['ajuda', /^(ajuda|socorro)$|\b(como funciona|o que (eu )?(tenho|preciso) (que |de )?fazer|nao entendi (nada|o que))\b/],
  ['elogio', /\b((voce|vc) (e|eh) (muito )?(legal|fofa|fofo|linda|lindo|top|incrivel|demais)|gostei de (voce|vc)|amei (voce|vc))\b/],
  ['ofensa', /\b(porra|caralho|merda|fdp|puta|vsf|vtnc|idiota|burr[oa]|lixo|cu|otari[oa]|imbecil|babaca|arrombad[oa])\b/],
  ['zoeira', /^(kk+|ha(ha)+|rs(rs)*|asdf\w*|teste|testando|oi+|ola+|eae|e ai|alo+)$/],
]

export function intencaoGlobal(texto: string): IntencaoGlobal | null {
  const t = normalizar(semPontuacaoFinal(texto))
  for (const [intencao, re] of REGRAS_GLOBAIS) if (re.test(t)) return intencao
  return null
}

// ───────────────────────── sim / não ─────────────────────────

export function simOuNao(texto: string): 'sim' | 'nao' | null {
  const t = normalizar(semPontuacaoFinal(texto))
  if (/\b(sem problema|nao tem problema|claro que sim|com certeza|nao tem erro)\b/.test(t)) return 'sim'
  if (/\b(nao|n|nem|negativo|jamais|nunca|nao autorizo|errado|errada|incorreto|ta errado)\b/.test(t)) return 'nao'
  if (/\b(sim|s|pode|claro|autorizo|aceito|bora|partiu|ok|okay|beleza|blz|isso|certo|certinho|correto|exato|exatamente|positivo|uhum|aham|fechou|vamos|vamo|vambora|tudo certo|ta certo|perfeito|yes|show|top|demorou|sigo|seguir|continuar|manda|massa)\b/.test(t)) return 'sim'
  return null
}

// ───────────────────────── nome ─────────────────────────

const PARTICULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e', 'di', 'du'])

/** Palavras que nunca começam um nome: a pessoa respondeu outra coisa ("sim", "não sei", "tudo bem"). */
const NAO_NOME = new Set([
  'sim', 'nao', 'ok', 'okay', 'tudo', 'sei', 'pode', 'nenhum', 'nenhuma', 'qual', 'quem', 'que', 'oque', 'como', 'porque', 'por',
  'talvez', 'beleza', 'blz', 'teste', 'nada', 'eu', 'voce', 'vc', 'isso', 'aquilo', 'obrigado', 'obrigada', 'bom', 'boa', 'legal',
  'certo', 'oi', 'ola', 'tchau', 'hum', 'hmm', 'ah', 'eh', 'uhum', 'aham', 'meu', 'minha', 'nome', 'prefiro', 'quero', 'vou', 'esta',
  'to', 'ta', 'estou', 'agora', 'depois', 'espera', 'calma', 'onde', 'quando', 'cade', 'ue', 'hein', 'bora', 'vamos', 'ainda',
])

/** Capitaliza respeitando partículas ("da", "de") e partes com hífen ou apóstrofo ("Ana-Luísa", "D'Ávila"). */
export function capitalizarNome(s: string) {
  return s
    .toLowerCase()
    .split(' ')
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.replace(/(^|[-'’])(\p{L})/gu, (_, sep: string, l: string) => sep + l.toUpperCase())))
    .join(' ')
}

export function extrairNome(texto: string): { primeiro: string; completo: string; temSobrenome: boolean } | null {
  let t = semPontuacaoFinal(texto)
    .replace(/\s+/g, ' ')
    .replace(/^(oi|ola|olá|e a[ií]|eae|opa|bom dia|boa tarde|boa noite)[,!\s]+/i, '')
    .replace(/^((o )?meu nome( completo)? (é|e)|(eu )?me chamo|(eu )?sou( o| a)?|aqui (é|e)( o| a)?|pode me chamar de|me chama de|nome:?)\s+/i, '')
    .replace(/^(é|e)\s+/i, '')
    .replace(/^((o )?(meu )?sobrenome( é| e)?|é)\s+/i, '')
  // "Lucas e meu sobrenome é Silva" / "Lucas, sobrenome Silva"
  t = t.replace(/,?\s+(e )?(o )?(meu )?sobrenome (é |e )?/i, ' ').trim()
  t = t.replace(/[,]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!t || /\d|@/.test(t)) return null
  if (!/^[\p{L}'’ -]+$/u.test(t)) return null
  const partes = t.split(' ').filter(Boolean)
  if (partes.length > 7 || partes.some((p) => p.length > 20)) return null
  if (partes[0].replace(/[-'’]/g, '').length < 2) return null
  if (NAO_NOME.has(normalizar(partes[0]))) return null
  t = capitalizarNome(partes.join(' '))
  const nomes = t.split(' ')
  const temSobrenome = nomes.filter((p) => !PARTICULAS.has(p.toLowerCase())).length >= 2
  return { primeiro: nomes[0], completo: t, temSobrenome }
}

// ───────────────────────── números por extenso ─────────────────────────

const UNIDADES: Record<string, number> = {
  zero: 0, um: 1, uma: 1, primeiro: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7,
  oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15,
  dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40,
  cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100,
  duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600,
  setecentos: 700, oitocentos: 800, novecentos: 900,
}

/** "dois mil e oito" → 2008 · "mil novecentos e noventa e nove" → 1999 · "doze" → 12 */
export function porExtenso(trecho: string): number | null {
  const palavras = normalizar(trecho).split(/[\s-]+/).filter((p) => p && p !== 'e')
  if (!palavras.length) return null
  let total = 0
  let atual = 0
  for (const p of palavras) {
    if (/^\d+$/.test(p)) atual += Number(p)
    else if (p === 'mil') { total += (atual || 1) * 1000; atual = 0 }
    else if (p in UNIDADES) atual += UNIDADES[p]
    else return null
  }
  return total + atual
}

// ───────────────────────── data de nascimento ─────────────────────────

const MESES: Record<string, number> = {
  janeiro: 1, jan: 1, fevereiro: 2, fev: 2, marco: 3, mar: 3, abril: 4, abr: 4, maio: 5, mai: 5,
  junho: 6, jun: 6, julho: 7, jul: 7, agosto: 8, ago: 8, setembro: 9, set: 9, outubro: 10, out: 10,
  novembro: 11, nov: 11, dezembro: 12, dez: 12,
}

function anoCompleto(a: number, hoje: Date) {
  if (a >= 100) return a
  const atual = hoje.getFullYear() % 100
  return a <= atual ? 2000 + a : 1900 + a
}

export type Nascimento = { iso: string; idade: number; plausivel: boolean }

const SEP = String.raw`\s*(?:[/.\-]|\s+(?:de|do)\s+|\s+)\s*`

export function extrairData(texto: string, hoje = new Date()): Nascimento | null {
  const t = normalizar(texto)
    .replace(/[,;]/g, ' ')
    .replace(/[.\s]+$/g, '')
    .replace(/^(eu )?(nasci|nascimento|data de nascimento|minha data de nascimento e|e)\s*(e\s+)?(em|no dia|dia|a)?\s*/, '')
    .replace(/^(no )?dia /, '')
    .replace(/\s+/g, ' ')
    .trim()
  let d: number | null = null, m: number | null = null, a: number | null = null

  const num = t.match(new RegExp(String.raw`(?:^|\s)(\d{1,2})${SEP}(\d{1,2})${SEP}(\d{2}|\d{4})(?:$|\s)`))
  if (num) {
    d = +num[1]; m = +num[2]; a = anoCompleto(+num[3], hoje)
  } else if (/^\d{8}$/.test(t.replace(/\s/g, ''))) {
    const s = t.replace(/\s/g, ''); d = +s.slice(0, 2); m = +s.slice(2, 4); a = +s.slice(4)
  } else {
    // por extenso ou misto: "12 de março de 2008", "doze de março de dois mil e oito", "2008, 12 de março"
    const palavras = t.split(' ')
    const iMes = palavras.findIndex((p) => p in MESES && p.length > 3) >= 0
      ? palavras.findIndex((p) => p in MESES && p.length > 3)
      : palavras.findIndex((p) => p in MESES)
    if (iMes < 0) return null
    m = MESES[palavras[iMes]]
    // dia: o que vem antes de "de <mês>"
    let fimDia = iMes - 1
    if (palavras[fimDia] === 'de' || palavras[fimDia] === 'do') fimDia--
    let iniDia = fimDia
    while (iniDia - 1 >= 0 && !/^\d{4}$/.test(palavras[iniDia - 1]) && (palavras[iniDia - 1] in UNIDADES || palavras[iniDia - 1] === 'e')) iniDia--
    const trechoDia = palavras.slice(iniDia, fimDia + 1).join(' ')
    d = /^\d{1,2}$/.test(trechoDia) ? +trechoDia : porExtenso(trechoDia)
    // ano: depois do mês ("de 2008", "de dois mil e oito") ou um número de 4 dígitos em qualquer lugar
    const depois = palavras.slice(iMes + 1)
    if (depois[0] === 'de' || depois[0] === 'do') depois.shift()
    const trechoAno = depois.join(' ')
    const quatro = t.match(/\b(19|20)\d{2}\b/)
    if (/^\d{2,4}$/.test(trechoAno)) a = anoCompleto(+trechoAno, hoje)
    else if (trechoAno) { const x = porExtenso(trechoAno); a = x !== null && x >= 1900 ? x : quatro ? +quatro[0] : null }
    else if (quatro) a = +quatro[0]
  }
  if (!d || !m || !a) return null
  const data = new Date(a, m - 1, d)
  if (data.getFullYear() !== a || data.getMonth() !== m - 1 || data.getDate() !== d) return null

  let idade = hoje.getFullYear() - a
  if (hoje.getMonth() < m - 1 || (hoje.getMonth() === m - 1 && hoje.getDate() < d)) idade--
  const iso = `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return { iso, idade, plausivel: idade >= 10 && idade <= 90 }
}

export function faixaEtaria(idade: number): 'jovem' | 'adulto' | 'experiente' {
  return idade < 18 ? 'jovem' : idade < 25 ? 'adulto' : 'experiente'
}

// ───────────────────────── escolaridade ─────────────────────────

export type Escolaridade = 'fundamental' | 'em_cursando' | 'em_incompleto' | 'em_completo' | 'tecnico' | 'sup_cursando' | 'sup_completo'

/** Opções em botões (as mais comuns). As demais são reconhecidas na fala/texto. */
export const OPCOES_ESCOLARIDADE: { valor: Escolaridade; rotulo: string }[] = [
  { valor: 'em_cursando', rotulo: 'Cursando o ensino médio' },
  { valor: 'em_completo', rotulo: 'Terminei o ensino médio' },
  { valor: 'tecnico', rotulo: 'Fazendo ou fiz técnico' },
  { valor: 'sup_cursando', rotulo: 'Tô na faculdade' },
  { valor: 'sup_completo', rotulo: 'Já me formei' },
]

export const ROTULO_ESCOLARIDADE: Record<Escolaridade, string> = {
  fundamental: 'Ensino fundamental',
  em_cursando: 'Cursando o ensino médio',
  em_incompleto: 'Médio incompleto',
  em_completo: 'Ensino médio completo',
  tecnico: 'Técnico',
  sup_cursando: 'Cursando faculdade',
  sup_completo: 'Ensino superior completo',
}

export function extrairEscolaridade(texto: string): Escolaridade | null {
  const t = normalizar(texto)
  const terminou = /\b(terminei|conclui|completo|completei|formei|formado|formada|acabei|ja fiz|fiz)\b/.test(t)
  const parou = /\b(parei|larguei|abandonei|sai da escola|incompleto|nao terminei|nao conclui|nao acabei)\b/.test(t)
  const superior = /\b(faculdade|graduacao|universidade|superior|facul|bacharelado|licenciatura|tecnologo)\b/.test(t)
  const medio = /\b(ensino medio|medio|colegial|[123] ano|primeiro ano|segundo ano|terceiro ano)\b/.test(t)

  if (/\b(pos|pos-graduacao|mestrado|doutorado|mba|especializacao)\b/.test(t)) return 'sup_completo'
  if (/\b(tecnico|etec|senai|senac)\b/.test(t)) return 'tecnico'
  if (superior) return terminou && !parou ? 'sup_completo' : 'sup_cursando'
  if (/\b(eja|supletivo|encceja)\b/.test(t)) return 'em_cursando'
  if (parou && (medio || /\b(estudar|escola|estudos)\b/.test(t))) return 'em_incompleto'
  if (/\b(cursinho|pre-vestibular|pre vestibular|prestando vestibular|fazendo vestibular)\b/.test(t)) return 'em_completo'
  if (medio) return terminou ? 'em_completo' : 'em_cursando'
  if (/\b(fundamental|ginasio|[6789] ano|sexto ano|setimo ano|oitavo ano|nono ano)\b/.test(t)) return 'fundamental'
  if (/\b(me formei|sou formad[oa])\b/.test(t)) return 'sup_completo'
  if (/\b(escola|vestibular)\b/.test(t)) return terminou ? 'em_completo' : 'em_cursando'
  return null
}

// ───────────────────────── cidade ─────────────────────────

const CIDADES_CONHECIDAS = [
  'Jundiaí', 'Várzea Paulista', 'Campo Limpo Paulista', 'Itupeva', 'Louveira', 'Cabreúva', 'Jarinu',
  'Itatiba', 'Vinhedo', 'Valinhos', 'Campinas', 'Cajamar', 'Franco da Rocha', 'Francisco Morato',
  'Caieiras', 'Atibaia', 'Indaiatuba', 'Salto', 'Itu', 'Bragança Paulista', 'Morungaba', 'Pirapora do Bom Jesus',
  'São Paulo', 'Sorocaba', 'Santana de Parnaíba', 'Mairiporã', 'Bom Jesus dos Perdões', 'Nazaré Paulista',
]
// regiao = cidades vizinhas de Jundiaí (até Pirapora na lista acima)
const REGIAO = new Set(CIDADES_CONHECIDAS.slice(1, 22).map(normalizar))
/** Jeitos curtos de falar o nome (como a pessoa responde de verdade). */
const APELIDOS: Record<string, string> = {
  varzea: 'Várzea Paulista', 'campo limpo': 'Campo Limpo Paulista', sampa: 'São Paulo', 'sao paulo capital': 'São Paulo',
  capital: 'São Paulo', braganca: 'Bragança Paulista', 'franco': 'Franco da Rocha', morato: 'Francisco Morato',
  pirapora: 'Pirapora do Bom Jesus', 'santana de parnaiba': 'Santana de Parnaíba', 'bom jesus': 'Bom Jesus dos Perdões',
  sp: 'São Paulo',
}
const NAO_CIDADE = /\b(sim|nao|sei|ok|okay|tudo|bem|perto|daqui|aqui|longe|nenhuma|qualquer|talvez|cidade|moro|interior|bairro|rua|centro|zona)\b/

export function extrairCidade(texto: string): { nome: string; relacao: 'jundiai' | 'regiao' | 'outra' } | null {
  let t = normalizar(semPontuacaoFinal(texto)).replace(/[,;]/g, ' ').replace(/\s+/g, ' ')
  if (!t || /\d|@/.test(t)) return null
  // "Jundiaí, São Paulo" / "Jundiaí - SP": o estado no fim não é a cidade
  const semEstado = t.replace(/\s*-?\s*(estado de )?(sao paulo|sp)$/, '').trim()
  if (semEstado && semEstado !== t && CIDADES_CONHECIDAS.some((c) => ` ${semEstado} `.includes(` ${normalizar(c)} `))) t = semEstado
  const relacao = (n: string) => (n === 'jundiai' ? 'jundiai' as const : REGIAO.has(n) ? 'regiao' as const : 'outra' as const)

  // 1) cidade conhecida (ou apelido) citada em qualquer lugar da frase — vale a mais longa
  const achar = (alvo: string) => new RegExp(`(^|\\s)${alvo.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}($|\\s)`).test(t)
  const conhecida = CIDADES_CONHECIDAS.map((c) => [normalizar(c), c] as const).filter(([n]) => achar(n)).sort((x, y) => y[0].length - x[0].length)[0]
  if (conhecida) return { nome: conhecida[1], relacao: relacao(conhecida[0]) }
  // "sp" sozinho só vale se for a resposta inteira (em "Jundiaí SP" a cidade já foi achada acima)
  const apelido = Object.entries(APELIDOS).filter(([a]) => (a === 'sp' ? t === 'sp' : achar(a))).sort((x, y) => y[0].length - x[0].length)[0]
  if (apelido) return { nome: apelido[1], relacao: relacao(normalizar(apelido[1])) }

  // 2) outra cidade: limpa o "moro em", o "- SP" e afins
  const limpo = semPontuacaoFinal(texto)
    .replace(/^(eu )?(moro|vivo|sou|fico|resido)\s+(em|de|no|na|aqui em)\s+/i, '')
    .replace(/^(aqui )?(em|de|no|na)\s+/i, '')
    .replace(/^(a )?cidade (de |é |e )?/i, '')
    .replace(/\s*[-/,]?\s*(sp|mg|rj|pr|sc|rs|go|ba|pe|ce|df|es|ms|mt)$/i, '')
    .replace(/\s*[-/,]\s*(s[aã]o paulo|minas gerais|rio de janeiro)$/i, '')
    .replace(/\s+mesmo$/i, '')
    .trim()
  const n = normalizar(limpo)
  if (!n || n.split(' ').length > 5 || !/^[\p{L}' -]+$/u.test(limpo) || NAO_CIDADE.test(n) || n.length < 3) return null
  return { nome: capitalizarNome(limpo), relacao: relacao(n) }
}

// ───────────────────────── telefone ─────────────────────────

const DIGITOS: Record<string, string> = {
  zero: '0', um: '1', uma: '1', dois: '2', duas: '2', tres: '3', quatro: '4', cinco: '5',
  seis: '6', meia: '6', sete: '7', oito: '8', nove: '9',
}

export function extrairTelefone(texto: string): { digitos: string; formatado: string } | null {
  const palavras = normalizar(texto).split(/[\s,.()+-]+/).filter(Boolean)
  let d = ''
  for (let i = 0; i < palavras.length; i++) {
    const p = palavras[i]
    if (p in DIGITOS) d += DIGITOS[p]
    else if (p in UNIDADES && UNIDADES[p] >= 10) {
      // dezenas faladas: "onze", "dezenove", "vinte e um"
      let n = UNIDADES[p]
      if (n % 10 === 0 && n < 100 && palavras[i + 1] === 'e' && palavras[i + 2] in DIGITOS) { n += +DIGITOS[palavras[i + 2]]; i += 2 }
      d += String(n)
    } else d += p.replace(/\D/g, '')
  }
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2)
  if (d.startsWith('0')) d = d.slice(1)
  if (d.length !== 10 && d.length !== 11) return null
  if (Number(d.slice(0, 2)) < 11) return null
  // celular tem 9 na frente; fixo começa com 2–5
  if (d.length === 11 && d[2] !== '9') return null
  const formatado = d.length === 11
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return { digitos: d, formatado }
}

export function mascararTelefone(valor: string) {
  const d = valor.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

// ───────────────────────── e-mail ─────────────────────────

const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com.br', 'yahoo.com', 'icloud.com', 'live.com', 'bol.com.br', 'uol.com.br', 'outlook.com.br', 'hotmail.com.br']

function distancia(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

export function extrairEmail(texto: string): { email: string; sugestao?: string } | null {
  let e = normalizar(texto)
    .replace(/^((o )?meu (e-?mail|email) (e|eh)|(o )?(e-?mail|email)( e)?:?|e)\s+/, '')
    .replace(/\s+arroba\s+|\s*arroba\s*/g, '@')
    .replace(/\s+ponto\s+|\s*ponto\s*/g, '.')
    .replace(/\s+(underline|underscore|sublinhado)\s+/g, '_')
    .replace(/\s+(traco|hifen|tracinho)\s+/g, '-')
  // texto com o e-mail no meio de uma frase: pega o trecho com @
  const achado = e.match(/[a-z0-9._%+-]+@[a-z0-9.-]+/)
  e = (achado ? achado[0] : e.replace(/\s+/g, '')).replace(/[.\-_]+$/g, '')
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e)) return null
  const [usuario, dominio] = e.split('@')
  if (DOMINIOS.includes(dominio)) return { email: e }
  const proximo = DOMINIOS.map((d) => [d, distancia(d, dominio)] as const).sort((x, y) => x[1] - y[1])[0]
  return proximo[1] <= 2 ? { email: e, sugestao: `${usuario}@${proximo[0]}` } : { email: e }
}

// ───────────────────────── correção do resumo ─────────────────────────

export type CampoCorrigivel = 'nome' | 'nascimento' | 'escolaridade' | 'cidade' | 'telefone' | 'email'

/** "o e-mail tá errado", "a data", "meu zap" → qual campo corrigir. */
export function extrairCampo(texto: string): CampoCorrigivel | null {
  const t = normalizar(texto)
  if (/\b(e-?mail|email|meio)\b/.test(t)) return 'email'
  if (/\b(zap|whats|whatsapp|zapzap|telefone|celular|numero|fone)\b/.test(t)) return 'telefone'
  if (/\b(data|nascimento|aniversario|idade|nasci)\b/.test(t)) return 'nascimento'
  if (/\b(estudo|estudos|escolaridade|escola|ensino|faculdade|serie)\b/.test(t)) return 'escolaridade'
  if (/\b(cidade|moro|endereco)\b/.test(t)) return 'cidade'
  if (/\b(nome|sobrenome)\b/.test(t)) return 'nome'
  return null
}

/** "ler os termos", "quero ver os termos" */
export const pedeTermos = (texto: string) => /\b(termo|termos|ler|regras|politica|lgpd|detalhes)\b/.test(normalizar(texto))
