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
import type { EdicaoId } from '@/jogo/teste/edicoes'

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

// ───────────── teste rápido (Uni por um dia) ─────────────

const CHAVE_UNI = 'tv-anchieta:uni'
export type UniSalvo = { personagem: PersonagemSalvo; respostas: Respostas; em: string }
/** Recarregou a página no meio do teste: volta à pergunta em que estava (vale por meia hora). */
export function lerUni(): UniSalvo | null {
  const u = ler<UniSalvo>(CHAVE_UNI)
  return u?.respostas && Date.now() - Date.parse(u.em) < 30 * 60e3 ? u : null
}
export const salvarUni = (u: Omit<UniSalvo, 'em'>) => gravar(CHAVE_UNI, { ...u, em: new Date().toISOString() })
export const apagarUni = () => apagar(CHAVE_UNI)

// ───────────── resultados ─────────────

export type ResultadoSalvo = { id: string; em: string; personagem: PersonagemSalvo; guia: GuiaId; respostas: Respostas; sapos?: number; /** Sem edição: o jogo do Prédio. */ edicao?: EdicaoId }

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

// ───────────── abertura ─────────────

const CHAVE_ABERTURA = 'tv-anchieta:abertura-vista'
/** Quem já viu a abertura da HQ (ou já terminou uma partida) pode pulá-la na próxima vez. */
export const aberturaVista = () => ler<boolean>(CHAVE_ABERTURA) === true || lerResultados().some((r) => r.edicao !== 'uni')
export const marcarAberturaVista = () => gravar(CHAVE_ABERTURA, true)

// ───────────── convite de amigo ("jogue e compare comigo") ─────────────

const CHAVE_CONVITE = 'tv-anchieta:convite'
export type ConviteSalvo = { codigo: string; em: string }
/** O convite que chegou por link (o código do amigo); fica até a pessoa terminar e ver a dupla. */
export const lerConvite = () => ler<ConviteSalvo>(CHAVE_CONVITE)
export const salvarConvite = (codigo: string) => gravar(CHAVE_CONVITE, { codigo, em: new Date().toISOString() })
export const apagarConvite = () => apagar(CHAVE_CONVITE)

// ───────────── jogador (nome no início; contato no fim, para desbloquear o resultado) ─────────────

const CHAVE_JOGADOR = 'tv-anchieta:jogador'
/** Os dados de quem joga neste aparelho (quem veio da conversa antiga herda os dados de lá). */
export const lerJogador = (): Dados => ({ ...lerConversa()?.dados, ...ler<Dados>(CHAVE_JOGADOR) })
export const salvarJogador = (d: Partial<Dados>) => gravar(CHAVE_JOGADOR, { ...lerJogador(), ...d })
/** O resultado só abre com o cadastro completo e o aceite (uma vez por aparelho). */
export const cadastroCompleto = (d: Dados = lerJogador()) =>
  !!(d.nomeCompleto && d.nascimento && d.escolaridade && d.cidade && d.telefone && d.email && d.consentimento?.aceito)

/** Primeiro nome de quem jogou, para o convite e a dupla. */
export const primeiroNomeSalvo = () => lerJogador().nome?.split(' ')[0] ?? null
