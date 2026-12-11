/**
 * O que fica salvo NESTE aparelho (localStorage), para a pessoa nunca perder o caminho:
 * - a conversa (mensagens, dados, se a introdução já foi ouvida e se terminou);
 * - a partida em andamento (personagem e respostas até a última sala);
 * - o histórico de resultados (cada partida terminada, com data e hora).
 * Tudo é opcional: sem storage (aba anônima, bloqueio), o teste funciona do mesmo jeito, só não lembra.
 */
import type { Dados } from '@/conversa/motor'
import type { GuiaId } from '@/conversa/roteiro'
import type { Respostas } from '@/jogo/teste/diagnostico'

export type PersonagemSalvo = 'caio' | 'lia' | 'victor'

const CHAVE_CONVERSA = 'tv-anchieta:conversa'
const CHAVE_PARTIDA = 'tv-anchieta:partida'
const CHAVE_RESULTADOS = 'tv-anchieta:resultados'

function ler<T>(chave: string): T | null {
  try { return JSON.parse(localStorage.getItem(chave) ?? 'null') as T | null } catch { return null }
}
function gravar(chave: string, valor: unknown) {
  try { localStorage.setItem(chave, JSON.stringify(valor)) } catch { /* sem storage */ }
}
function apagar(chave: string) {
  try { localStorage.removeItem(chave) } catch { /* ok */ }
}

// ───────────── conversa ─────────────

export type MensagemSalva = { autor: 'guia' | 'usuario'; texto: string; cartao?: 'resumo' | 'termos'; dados?: Dados }
export type ConversaSalva = {
  guia: GuiaId
  dados: Dados
  mensagens?: MensagemSalva[]
  /** A introdução do guia já foi ouvida: na volta, não repete. */
  introVista?: boolean
  /** A conversa terminou (o jogo está liberado). */
  fim?: boolean
}

export const lerConversa = () => ler<ConversaSalva>(CHAVE_CONVERSA)
export function salvarConversa(parcial: Partial<ConversaSalva> & { guia: GuiaId }) {
  const atual = lerConversa()
  const base = atual?.guia === parcial.guia ? atual : { guia: parcial.guia, dados: {} }
  gravar(CHAVE_CONVERSA, { ...base, ...parcial })
}
export const apagarConversa = () => apagar(CHAVE_CONVERSA)
/** Há algo para continuar (a introdução já passou ou algum dado foi respondido). */
export function temConversa() {
  const c = lerConversa()
  return !!c && (!!c.introVista || Object.keys(c.dados ?? {}).length > 0)
}

// ───────────── partida ─────────────

export type PartidaSalva = { personagem: PersonagemSalvo; guia: GuiaId; respostas: Respostas; em: string }

export const lerPartida = () => ler<PartidaSalva>(CHAVE_PARTIDA)
export const salvarPartida = (p: Omit<PartidaSalva, 'em'>) => gravar(CHAVE_PARTIDA, { ...p, em: new Date().toISOString() })
export const apagarPartida = () => apagar(CHAVE_PARTIDA)

// ───────────── resultados ─────────────

export type ResultadoSalvo = { id: string; em: string; personagem: PersonagemSalvo; guia: GuiaId; respostas: Respostas }

export function lerResultados(): ResultadoSalvo[] {
  const r = ler<ResultadoSalvo[]>(CHAVE_RESULTADOS)
  return Array.isArray(r) ? r.filter((x) => x && x.respostas && x.em) : []
}
export function salvarResultado(r: Omit<ResultadoSalvo, 'id' | 'em'>) {
  const novo: ResultadoSalvo = { ...r, id: `r${Date.now().toString(36)}`, em: new Date().toISOString() }
  // os mais recentes primeiro; guarda até 20 partidas
  gravar(CHAVE_RESULTADOS, [novo, ...lerResultados()].slice(0, 20))
  return novo
}
