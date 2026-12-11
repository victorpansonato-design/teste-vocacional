/**
 * Falas gravadas do jogo (public/audio/abertura/<voz>): manifesto, legenda sem as marcações de
 * interpretação e o instante em que cada caractere da legenda é dito.
 */
import { FALAS, legenda as semMarcacoes, type ChaveFalaAbertura } from './falas'

export type Letra = [string, number, number]

/** `url` nulo: fala ainda sem gravação (a legenda anda no ritmo de leitura, em silêncio). */
export type FalaPronta = { url: string | null; legenda: string; tempos: number[]; duracao: number }
type ItemManifest = { arquivo: string; duracao: number; legenda: string; letras: Letra[] }
const manifestos = new Map<string, Promise<Record<string, ItemManifest> | null>>()

export function manifesto(voz: string) {
  let p = manifestos.get(voz)
  if (!p) {
    p = fetch(`/audio/abertura/${voz}/manifest.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    manifestos.set(voz, p)
  }
  return p
}

/** Legenda (sem marcações) com o instante em que cada caractere é dito. */
export function montarLegenda(letras: Letra[]) {
  const txt: string[] = []
  const tempos: number[] = []
  let marcacao = false
  for (const [ch, t0] of letras) {
    if (ch === '[') { marcacao = true; continue }
    if (ch === ']') { marcacao = false; continue }
    if (marcacao) continue
    if (/\s/.test(ch) && (!txt.length || /\s/.test(txt[txt.length - 1]))) continue
    txt.push(/\s/.test(ch) ? ' ' : ch)
    tempos.push(t0)
  }
  while (txt.length && txt[txt.length - 1] === ' ') { txt.pop(); tempos.pop() }
  return { legenda: txt.join(''), tempos }
}

export async function prepararFala(chave: ChaveFalaAbertura, voz: string): Promise<FalaPronta | null> {
  const m = await manifesto(voz)
  const item = m?.[chave]
  if (!item) return semGravacao(chave)
  const { legenda, tempos } = montarLegenda(item.letras)
  return { url: `/audio/abertura/${voz}/${item.arquivo}`, legenda, tempos, duracao: item.duracao }
}

/**
 * Fala gravada procurada pelo próprio texto (a Dona Cida: as falas dela saem das funções do jogo,
 * então o texto é a chave). Sem gravação, a legenda anda no ritmo de leitura, em silêncio.
 */
export async function falaPorTexto(voz: string, texto: string): Promise<FalaPronta> {
  const item = (await manifesto(voz))?.[texto]
  if (!item) return ritmoDeLeitura(texto)
  const { legenda, tempos } = montarLegenda(item.letras)
  return { url: `/audio/abertura/${voz}/${item.arquivo}`, legenda, tempos, duracao: item.duracao }
}

/** Quantos caracteres da legenda já foram ditos no instante `ms`. */
export function ditosAte(tempos: number[], ms: number) {
  let n = 0
  while (n < tempos.length && tempos[n] <= ms) n++
  return n
}

/** Fala sem gravação (voz ainda não escolhida): legenda no ritmo de leitura da conversa. */
export function semGravacao(chave: ChaveFalaAbertura): FalaPronta {
  return ritmoDeLeitura(semMarcacoes(FALAS[chave].texto))
}

/** Fala só escrita (sem áudio, custo zero): o texto aparece no ritmo de quem lê em voz alta. */
export function ritmoDeLeitura(texto: string): FalaPronta {
  const tempos: number[] = []
  let t = 0
  for (const ch of texto) {
    tempos.push(t)
    t += /[.!?…]/.test(ch) ? 300 : /[,;:—]/.test(ch) ? 140 : ch === ' ' ? 30 : 48
  }
  return { url: null, legenda: texto, tempos, duracao: t + 200 }
}
