/**
 * "Jogue e compare comigo": o resultado viaja no próprio link (sem servidor). O link leva só o
 * primeiro nome, o personagem e as escolhas (o índice da opção em cada decisão); quem abre recalcula
 * o perfil com o mesmo diagnóstico. Nada de telefone, e-mail ou idade.
 */
import { DECISOES, type Decisao } from '../teste/decisoes'
import type { Respostas } from '../teste/diagnostico'
import type { PersonagemId } from './areas'

export type Convite = { nome: string; personagem: PersonagemId; respostas: Respostas }

const PERSONAGENS: PersonagemId[] = ['caio', 'lia', 'victor']
export const PARAMETRO = 'comparar'

/** Só o primeiro nome, curto e sem caracteres que quebrem o link. */
const primeiroNome = (n: string) => n.trim().split(/\s+/)[0]?.replace(/[^\p{L}\p{M}'-]/gu, '').slice(0, 20) ?? ''

const base64url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const deBase64url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))

export function codificar(c: Convite, decisoes: Decisao[] = DECISOES): string {
  const r = decisoes.map((d) => (c.respostas[d.id] ?? []).map((id) => d.opcoes.findIndex((o) => o.id === id)).filter((i) => i >= 0).join('')).join('.')
  return base64url(JSON.stringify({ n: primeiroNome(c.nome), p: c.personagem, r }))
}

export function decodificar(codigo: string, decisoes: Decisao[] = DECISOES): Convite | null {
  try {
    const j = JSON.parse(deBase64url(codigo)) as { n?: unknown; p?: unknown; r?: unknown }
    if (typeof j.r !== 'string' || !PERSONAGENS.includes(j.p as PersonagemId)) return null
    const partes = j.r.split('.')
    if (partes.length !== decisoes.length) return null
    const respostas: Respostas = {}
    for (const [k, d] of decisoes.entries()) {
      const ids = [...partes[k]].map((ch) => d.opcoes[Number(ch)]?.id)
      if (!ids.length || ids.some((id) => !id) || ids.length > (d.escolhas ?? 1)) return null
      respostas[d.id] = ids as string[]
    }
    return { nome: primeiroNome(typeof j.n === 'string' ? j.n : '') || 'Seu amigo', personagem: j.p as PersonagemId, respostas }
  } catch {
    return null
  }
}

export const linkDoConvite = (c: Convite, origem = location.origin) => `${origem}/?${PARAMETRO}=${codificar(c)}`
