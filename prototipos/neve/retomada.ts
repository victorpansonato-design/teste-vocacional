import { endTime, handling, landingTime, placas, turboRule } from './run.ts'
import { bonus, desafios, linhasRapidas, pistas, tempoManobra, Travessia, type Trecho } from './travessia.ts'

const chave = 'altitude.retomada.v1'
type Retomada = {
  viagem: Travessia
  modo: 'casual' | 'desafio' | 'assistida'
  manobras: number
  serieLocal: number
  melhorLocal: number
}

// Só estes valores contínuos vêm do armazenamento. Relógio da pista, equipamento,
// placar e eventos são reconstruídos a partir das decisões e do percurso.
const limites = {
  forward: [handling.cruise, handling.limit],
  age: [0, Number.MAX_SAFE_INTEGER],
  edge: [-1, 1],
  slip: [0, 8],
  braking: [0, 1],
  offset: [-5.45, 5.45],
  velocity: [-32, 32],
  steer: [-1, 1],
  braidLean: [-1, 1],
  encontro: [0, 1],
  hop: [0, 1],
  boost: [0, 1],
  impulse: [0, 1],
  sparks: [0, 1],
  energy: [0, 4],
  turbo: [0, 1],
  turboTime: [0, turboRule.seconds],
} as const
const campos = Object.keys(limites) as (keyof typeof limites)[]

function registro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function inteiro(valor: unknown, maximo: number): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 0 && valor <= maximo
}

function salvar(r: Trecho) {
  return {
    t: r.t,
    respostas: r.respostas,
    fisica: Object.fromEntries(campos.map((campo) => [campo, r[campo]])),
    touches: r.touches,
    trick: r.trick,
    coroas: r.coins.filter((c) => c.s <= r.s).map((c) => c.got),
    eventos: r.eventos.map((e) => e.acertou),
    acesas: [...r.acesas],
    atalhos: r.atalhos,
    manobra: r.instanteManobra,
    pouso: r.pouso,
  }
}

function restaurar(r: Trecho, dados: unknown, concluido: boolean): boolean {
  if (!registro(dados) || !Array.isArray(dados.respostas) || dados.respostas.length > r.pista.marcos.length)
    return false
  // choose aplica o mapeamento próprio de cada salto e avança o índice uma vez.
  // Não passar pela chegada do jogo nem registrar novamente as conquistas.
  for (const resposta of dados.respostas) {
    r.t = r.marco
    if (!r.choose(resposta)) return false
  }
  if (concluido) {
    if (r.respostas.length !== r.pista.marcos.length) return false
    r.t = endTime
  }
  if (dados.t !== r.t || !registro(dados.fisica)) return false
  for (const campo of campos) {
    const valor = dados.fisica[campo]
    const [min, max] = limites[campo]
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min || valor > max) return false
    r[campo] = valor
  }
  if (!inteiro(dados.touches, Number.MAX_SAFE_INTEGER) || typeof dados.trick !== 'boolean') return false
  r.touches = dados.touches
  r.trick = dados.trick

  // Nenhum marco fica na janela de coleta de uma coroa. A série pode ter
  // começado na pista anterior e o recorde desta pista começa zerado.
  const passadas = r.coins.filter((c) => c.s <= r.s)
  if (!Array.isArray(dados.coroas) || dados.coroas.length !== passadas.length) return false
  for (const [i, coroa] of passadas.entries()) {
    const pegou = dados.coroas[i]
    if (typeof pegou !== 'boolean') return false
    coroa.got = pegou
    if (pegou) {
      r.score++
      r.best = Math.max(r.best, ++r.streak)
    } else r.streak = 0
  }

  const vistos = desafios[r.chapter].filter((d) => d.s <= r.s)
  if (!Array.isArray(dados.eventos) || dados.eventos.length !== vistos.length) return false
  for (const [i, desafio] of vistos.entries()) {
    const acertou = dados.eventos[i]
    if (typeof acertou !== 'boolean') return false
    r.eventos.push({ desafio, acertou })
    if (acertou && bonus(desafio)) r.aneis++
  }
  // Os marcos ficam fora das faixas rápidas e das placas de gelo.
  if (!inteiro(dados.atalhos, linhasRapidas[r.chapter].filter((l) => l.s <= r.s).length)) return false
  r.atalhos = dados.atalhos
  if (!Array.isArray(dados.acesas) || dados.acesas.length > placas.length) return false
  for (const i of dados.acesas) {
    if (r.chapter !== 1 || !inteiro(i, placas.length - 1) || placas[i][1] > r.s || r.acesas.has(i))
      return false
    r.acesas.add(i)
  }
  const { manobra, pouso } = dados
  if (manobra !== null) {
    if (
      typeof manobra !== 'number' ||
      !Number.isFinite(manobra) ||
      r.t < landingTime ||
      manobra < tempoManobra.abre ||
      manobra > tempoManobra.fecha
    )
      return false
  }
  if (pouso !== 'normal' && pouso !== 'bom' && pouso !== 'perfeito') return false
  if (manobra === null) {
    if (pouso !== 'normal') return false
  } else if (pouso === 'perfeito' && (manobra < tempoManobra.ideal || manobra > tempoManobra.fimIdeal))
    return false
  r.restaurarSalto(manobra, pouso)
  return true
}

function decodificar(dados: unknown): Retomada | null {
  if (!registro(dados) || dados.versao !== 1) return null
  const { modo, manobras, serieLocal, melhorLocal, trechos } = dados
  if (modo !== 'casual' && modo !== 'assistida' && modo !== 'desafio') return null
  if (!Array.isArray(trechos) || !trechos.length || trechos.length > pistas.length) return null
  const viagem = new Travessia()
  for (const [i, trecho] of trechos.entries()) {
    if (i && !viagem.proximo()) return null
    if (!restaurar(viagem.atual, trecho, i < trechos.length - 1)) return null
  }
  const realizadas = viagem.trechos.filter((r) => r.instanteManobra !== null).length
  const recordeMaximo = Math.min(viagem.atual.score, viagem.atual.best)
  if (
    !inteiro(manobras, realizadas) ||
    !inteiro(melhorLocal, recordeMaximo) ||
    !inteiro(serieLocal, melhorLocal)
  )
    return null
  return { viagem, modo, manobras, serieLocal, melhorLocal }
}

export function gravarTrecho(
  viagem: Travessia,
  modo: string,
  manobras: number,
  serieLocal: number,
  melhorLocal: number,
): boolean {
  try {
    const dados = { versao: 1, modo, manobras, serieLocal, melhorLocal, trechos: viagem.trechos.map(salvar) }
    // Um pedido fora do ponto seguro conserva a última gravação válida.
    if (!decodificar(dados)) return false
    localStorage.setItem(chave, JSON.stringify(dados))
    return true
  } catch {
    return false
  }
}

export function recuperarTrecho(): Retomada | null {
  try {
    const bruto = localStorage.getItem(chave)
    return bruto && bruto.length <= 16_384 ? decodificar(JSON.parse(bruto)) : null
  } catch {
    return null
  }
}

export function apagarTrecho(): void {
  try {
    localStorage.removeItem(chave)
  } catch {
    /* armazenamento indisponível */
  }
}
