/**
 * Diagnóstico: das escolhas ao perfil e aos cursos (fundamento em docs/pesquisa/desenho-teste.md).
 *
 * 1. Perfil: soma os pesos das opções escolhidas e divide pelo máximo possível de cada tipo/área nas
 *    decisões (quem teve mais oportunidades não é favorecido).
 * 2. Afinidade com cada curso: correlação entre o perfil RIASEC e o código do curso (centrados na média,
 *    então o que conta é o desenho do perfil, não o tamanho) com peso 0,6, mais a preferência pela área
 *    do curso com peso 0,4.
 * 3. Explicação: as escolhas que mais puxaram cada curso viram as frases "por quê".
 */
import { AREAS, DECISOES, TIPOS, type Area, type Decisao, type Opcao, type Tipo } from './decisoes'

export type Curso = {
  id: string
  nome: string
  url: string
  area: Area
  /** Código de Holland do curso, 2 ou 3 letras em ordem de importância (ex.: 'SIR'). */
  codigo: string
  /** O que se aprende (da página oficial). */
  aprende: string[]
  grau?: string
  modalidades?: string[]
}

export type Respostas = Record<string, string[]> // id da decisão → ids das opções escolhidas

export type Perfil = {
  tipos: Record<Tipo, number>
  areas: Record<Area, number>
  /** Tipos em ordem decrescente. */
  ordem: Tipo[]
  /** Perfil sem um tipo que se destaque. */
  equilibrado: boolean
}

export type Sugestao = { curso: Curso; afinidade: number; porques: string[] }

const PESO_CODIGO = [1, 0.6, 0.35]

const zerosT = () => Object.fromEntries(TIPOS.map((t) => [t, 0])) as Record<Tipo, number>
const zerosA = () => Object.fromEntries(AREAS.map((a) => [a, 0])) as Record<Area, number>

/** Máximo que cada tipo/área pode somar nas decisões (respeitando quantas opções cada uma aceita). */
function maximos(decisoes: Decisao[]) {
  const t = zerosT()
  const a = zerosA()
  for (const d of decisoes) {
    const n = d.escolhas ?? 1
    for (const tipo of TIPOS) t[tipo] += d.opcoes.map((o) => o.tipos[tipo] ?? 0).sort((x, y) => y - x).slice(0, n).reduce((s, v) => s + v, 0)
    for (const area of AREAS) a[area] += d.opcoes.map((o) => o.areas[area] ?? 0).sort((x, y) => y - x).slice(0, n).reduce((s, v) => s + v, 0)
  }
  return { t, a }
}

function escolhidas(respostas: Respostas, decisoes: Decisao[]): Opcao[] {
  const lista: Opcao[] = []
  for (const d of decisoes) for (const id of respostas[d.id] ?? []) {
    const o = d.opcoes.find((x) => x.id === id)
    if (o) lista.push(o)
  }
  return lista
}

export function perfil(respostas: Respostas, decisoes: Decisao[] = DECISOES): Perfil {
  const max = maximos(decisoes)
  const tipos = zerosT()
  const areas = zerosA()
  for (const o of escolhidas(respostas, decisoes)) {
    for (const [t, v] of Object.entries(o.tipos) as [Tipo, number][]) tipos[t] += v
    for (const [a, v] of Object.entries(o.areas) as [Area, number][]) areas[a] += v
  }
  for (const t of TIPOS) tipos[t] = max.t[t] ? tipos[t] / max.t[t] : 0
  for (const a of AREAS) areas[a] = max.a[a] ? areas[a] / max.a[a] : 0
  const ordem = [...TIPOS].sort((x, y) => tipos[y] - tipos[x])
  const valores = TIPOS.map((t) => tipos[t])
  const equilibrado = Math.max(...valores) - Math.min(...valores) < 0.18 || tipos[ordem[0]] - tipos[ordem[2]] < 0.06
  return { tipos, areas, ordem, equilibrado }
}

/** Vetor RIASEC de um código de Holland. */
export function vetorDoCodigo(codigo: string): Record<Tipo, number> {
  const v = zerosT()
  ;[...codigo].forEach((ch, i) => { if ((TIPOS as readonly string[]).includes(ch)) v[ch as Tipo] = PESO_CODIGO[i] ?? 0.2 })
  return v
}

function centrar(v: Record<Tipo, number>) {
  const m = TIPOS.reduce((s, t) => s + v[t], 0) / TIPOS.length
  return TIPOS.map((t) => v[t] - m)
}

function correlacao(a: number[], b: number[]) {
  let ab = 0
  let aa = 0
  let bb = 0
  for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i] }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0
}

export function afinidade(p: Perfil, curso: Curso) {
  const r = correlacao(centrar(p.tipos), centrar(vetorDoCodigo(curso.codigo)))
  return 0.6 * ((r + 1) / 2) + 0.4 * p.areas[curso.area]
}

/**
 * As escolhas que mais aproximaram a pessoa deste curso (frases do resultado). As decisões nas salas
 * valem mais que a última (onde você se imagina), e uma frase já usada num curso acima perde força,
 * para cada curso contar um porquê diferente.
 */
function porques(curso: Curso, opcoes: Opcao[], usadas: Map<string, number>, finais: Set<string>) {
  const vc = vetorDoCodigo(curso.codigo)
  const escolhidas = opcoes
    .map((o) => {
      const peso = TIPOS.reduce((s, t) => s + (o.tipos[t] ?? 0) * vc[t], 0) + 0.8 * (o.areas[curso.area] ?? 0) * (finais.has(o.id) ? 0.35 : 1)
      return { o, peso: peso - 0.45 * (usadas.get(o.id) ?? 0) }
    })
    .filter((x) => x.peso > 0.3)
    .sort((x, y) => y.peso - x.peso)
    .slice(0, 2)
  for (const x of escolhidas) usadas.set(x.o.id, (usadas.get(x.o.id) ?? 0) + 1)
  return escolhidas.map((x) => x.o.evidencia)
}

/** De 3 a 5 cursos, do mais ao menos próximo; corta quando a afinidade cai muito em relação ao primeiro. */
export function sugerir(respostas: Respostas, cursos: Curso[], decisoes: Decisao[] = DECISOES): { perfil: Perfil; sugestoes: Sugestao[] } {
  const p = perfil(respostas, decisoes)
  const opcoes = escolhidas(respostas, decisoes)
  const ranking = cursos
    .map((curso) => ({ curso, afinidade: afinidade(p, curso) }))
    .sort((a, b) => b.afinidade - a.afinidade)
  // diversidade: no máximo 2 cursos com o mesmo código e a mesma área (cursos-irmãos, como várias
  // engenharias de computação, não tomam todas as vagas)
  const vistos = new Map<string, number>()
  const variados = ranking.filter((r) => {
    const chave = `${r.curso.codigo}:${r.curso.area}`
    const n = (vistos.get(chave) ?? 0) + 1
    vistos.set(chave, n)
    return n <= 2
  })
  const topo = variados[0]?.afinidade ?? 0
  const corte = variados.filter((r, i) => i < 3 || (i < 5 && r.afinidade >= topo - 0.1))
  // cobertura: as duas áreas preferidas sempre aparecem (quem escolheu lei e empresa vê Direito)
  const areas = [...AREAS].sort((a, b) => p.areas[b] - p.areas[a]).slice(0, 2).filter((a) => p.areas[a] > 0.5)
  for (const area of areas) {
    if (corte.some((r) => r.curso.area === area)) continue
    const melhor = variados.find((r) => r.curso.area === area)
    if (!melhor) continue
    if (corte.length < 5) corte.push(melhor)
    else corte[corte.length - 1] = melhor
  }
  const usadas = new Map<string, number>()
  const finais = new Set(decisoes.filter((d) => (d.escolhas ?? 1) > 1).flatMap((d) => d.opcoes.map((o) => o.id)))
  return { perfil: p, sugestoes: corte.map((r) => ({ ...r, porques: porques(r.curso, opcoes, usadas, finais) })) }
}

/** Como cada tipo aparece no resultado. */
export const NOMES_TIPOS: Record<Tipo, { nome: string; frase: string }> = {
  R: { nome: 'Mão na massa', frase: 'Você gosta de construir, consertar e ver a coisa funcionando.' },
  I: { nome: 'Investigação', frase: 'Você quer entender o porquê e vai atrás da causa.' },
  A: { nome: 'Criação', frase: 'Você pensa em forma, história e jeito de comunicar.' },
  S: { nome: 'Cuidado com pessoas', frase: 'Você olha primeiro para quem vai ser ajudado.' },
  E: { nome: 'Liderança', frase: 'Você puxa a frente, convence e faz acontecer.' },
  C: { nome: 'Organização', frase: 'Você coloca ordem, número e planejamento nas coisas.' },
}
