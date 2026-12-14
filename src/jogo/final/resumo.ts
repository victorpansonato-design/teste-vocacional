/**
 * O resumo do fim: tudo o que o Wrapped, o cartão dos Stories e a tela de cursos mostram, calculado
 * uma vez a partir das respostas (função pura, testável).
 */
import { CURSOS } from '../teste/cursos'
import { DECISOES, TIPOS, type Area, type Decisao, type Tipo } from '../teste/decisoes'
import { afinidade, sugerir, type Curso, type Perfil, type Respostas, type Sugestao } from '../teste/diagnostico'

export type EscolhaMarcante = { id: string; rotulo: string; foto: string; evidencia: string; sala: string }

export type Resumo = {
  perfil: Perfil
  sugestoes: Sugestao[]
  /** Área do curso que mais combina: define a roupa do personagem e a cor do cartão. */
  area: Area
  /** Áreas das sugestões, sem repetir, na ordem (até 3): as roupas que dá para experimentar. */
  areas: Area[]
  /** As escolhas que mais disseram sobre o perfil (até 3). */
  marcantes: EscolhaMarcante[]
  /** Outros cursos das áreas preferidas, para explorar além das sugestões. */
  explorar: Curso[]
  /** O segundo jeito de resolver e o curso que mais combina com ele (fora das sugestões). */
  outroLado: { tipo: Tipo; curso: Curso; porque: string | null } | null
  decisoes: number
}

export function resumir(respostas: Respostas, cursos: Curso[] = CURSOS, decisoes: Decisao[] = DECISOES): Resumo {
  const { perfil, sugestoes } = sugerir(respostas, cursos, decisoes)
  const area = sugestoes[0]?.curso.area ?? 'tecnologia'
  const areas = [...new Set(sugestoes.map((s) => s.curso.area))].slice(0, 3)

  // as escolhas que mais puxaram para os tipos que lideram o perfil (a última, a grade, fica de fora:
  // ali a pessoa só disse onde se imagina)
  const marcantes = decisoes
    .filter((d) => (d.escolhas ?? 1) === 1)
    .flatMap((d) => (respostas[d.id] ?? []).map((id) => ({ d, o: d.opcoes.find((x) => x.id === id) })))
    .filter((x): x is { d: Decisao; o: NonNullable<typeof x.o> } => !!x.o)
    .map(({ d, o }) => ({ d, o, peso: TIPOS.reduce((s, t) => s + (o.tipos[t] ?? 0) * perfil.tipos[t], 0) }))
    .sort((a, b) => b.peso - a.peso)
    .slice(0, 3)
    .map(({ d, o }) => ({ id: o.id, rotulo: o.rotulo, foto: o.foto, evidencia: o.evidencia, sala: d.nomeSala }))

  const sugeridos = new Set(sugestoes.map((s) => s.curso.id))
  const preferidas = [...new Set([area, ...(Object.keys(perfil.areas) as Area[]).sort((a, b) => perfil.areas[b] - perfil.areas[a])])].slice(0, 2)
  const explorar = preferidas.flatMap((a) => cursos.filter((c) => c.area === a && !sugeridos.has(c.id)).slice(0, 4)).slice(0, 6)

  // o "outro lado": o 2º jeito de resolver costuma sumir no ranking (o 1º manda); aqui ele aparece
  const t2 = perfil.ordem[1]
  const candidato = cursos
    .filter((c) => c.codigo[0] === t2 && !sugeridos.has(c.id))
    .map((c) => ({ c, a: afinidade(perfil, c) }))
    .sort((x, y) => y.a - x.a)[0]?.c
  const evidencia = decisoes
    .flatMap((d) => (respostas[d.id] ?? []).map((id) => d.opcoes.find((o) => o.id === id)))
    .filter((o): o is NonNullable<typeof o> => !!o && (o.tipos[t2] ?? 0) > 0 && (d0(o.id)))
    .sort((x, y) => (y.tipos[t2] ?? 0) - (x.tipos[t2] ?? 0))[0]?.evidencia ?? null
  const outroLado = candidato && perfil.tipos[t2] > 0 ? { tipo: t2, curso: candidato, porque: evidencia } : null

  return { perfil, sugestoes, area, areas, marcantes, explorar, outroLado, decisoes: decisoes.length }
}

/** A grade final (onde você se imagina) não conta como evidência de "fazer". */
const d0 = (id: string) => !id.startsWith('d9-')

/** Respostas prontas para a prévia do fim (?rota&final=lia&perfil=saude), sem jogar tudo. */
export const PERFIS_DEMO: Record<string, string[]> = {
  saude: ['pessoas', 'd2-ligar', 'd3-tremula', 'd4-video', 'd5-post', 'd6-cuidar', 'd7-voluntarios', 'd8-agentes', 'd9-clinica'],
  laboratorio: ['prototipo', 'd2-medir', 'd3-tremula', 'd4-orcamento', 'd5-lei', 'd6-causa', 'd7-app', 'd8-manual', 'd9-laboratorio', 'd9-clinica'],
  tecnologia: ['prototipo', 'd2-grafico', 'd3-resistente', 'd4-orcamento', 'd5-permissao', 'd6-causa', 'd7-app', 'd8-manual', 'd9-tecnologia', 'd9-laboratorio'],
  engenharias: ['prototipo', 'd2-medir', 'd3-resistente', 'd4-orcamento', 'd5-permissao', 'd6-cuidar', 'd7-antenas', 'd8-manual', 'd9-obra', 'd9-laboratorio'],
  comunicacao: ['pessoas', 'd2-ligar', 'd3-bonito', 'd4-video', 'd5-post', 'd6-causa', 'd7-voluntarios', 'd8-manual', 'd9-estudio', 'd9-empresa'],
  negocios: ['pessoas', 'd2-grafico', 'd3-bonito', 'd4-parcerias', 'd5-lei', 'd6-samu', 'd7-voluntarios', 'd8-agentes', 'd9-empresa'],
  direito: ['pessoas', 'd2-grafico', 'd3-tremula', 'd4-parcerias', 'd5-lei', 'd6-samu', 'd7-voluntarios', 'd8-agentes', 'd9-tribunal'],
  educacao: ['pessoas', 'd2-ligar', 'd3-tremula', 'd4-video', 'd5-post', 'd6-cuidar', 'd7-voluntarios', 'd8-aula', 'd9-sala-de-aula'],
}

export function respostasDemo(nome: string, decisoes: Decisao[] = DECISOES): Respostas {
  const ids = PERFIS_DEMO[nome] ?? PERFIS_DEMO.saude
  return Object.fromEntries(decisoes.map((d) => {
    const meus = d.opcoes.filter((o) => ids.includes(o.id)).map((o) => o.id)
    return [d.id, meus.length ? meus.slice(0, d.escolhas ?? 1) : [d.opcoes[0].id]]
  }))
}
