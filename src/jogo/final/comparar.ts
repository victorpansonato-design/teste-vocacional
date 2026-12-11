/** A dupla: compara dois resultados (sintonia, jeito de cada um, o que têm em comum e um curso para os dois). */
import { CURSOS } from '../teste/cursos'
import { TIPOS, type Tipo } from '../teste/decisoes'
import { afinidade, type Curso } from '../teste/diagnostico'
import type { Resumo } from './resumo'

export type Comparacao = {
  /** 35–100: quão parecidos são os jeitos de resolver (correlação dos seis tipos). */
  sintonia: number
  meu: Tipo
  dele: Tipo
  /** Tipos que estão entre os dois primeiros dos dois. */
  emComum: Tipo[]
  /** O curso que mais combina com os dois ao mesmo tempo. */
  cursoDaDupla: Curso | null
}

const centrar = (t: Record<Tipo, number>) => { const m = TIPOS.reduce((s, x) => s + t[x], 0) / TIPOS.length; return TIPOS.map((x) => t[x] - m) }

export function comparar(eu: Resumo, amigo: Resumo, cursos: Curso[] = CURSOS): Comparacao {
  const a = centrar(eu.perfil.tipos), b = centrar(amigo.perfil.tipos)
  const na = Math.hypot(...a), nb = Math.hypot(...b)
  const r = na && nb ? a.reduce((s, x, i) => s + x * b[i], 0) / (na * nb) : 1
  const top2 = (x: Resumo) => x.perfil.ordem.slice(0, 2)
  const emComum = top2(eu).filter((t) => top2(amigo).includes(t))
  // o curso da dupla: bom para os dois, sem favorecer quem tem a afinidade mais alta
  const cursoDaDupla = cursos
    .map((c) => { const x = afinidade(eu.perfil, c), y = afinidade(amigo.perfil, c); return { c, nota: Math.min(x, y) * 2 + x + y } })
    .sort((p, q) => q.nota - p.nota)[0]?.c ?? null
  // de 35% (jeitos opostos, que se completam) a 100% (o mesmo jeito): número baixo desanima a dupla
  return { sintonia: Math.round(35 + 65 * ((r + 1) / 2)), meu: eu.perfil.ordem[0], dele: amigo.perfil.ordem[0], emComum, cursoDaDupla }
}
