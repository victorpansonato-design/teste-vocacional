/**
 * Sincronia labial: transforma o instante de cada letra (vindo da HeyGen) em formas de boca.
 *
 * A Lia tem 6 formas desenhadas a partir do close (pasta personagens/lia/boca): fechada, a, e, o,
 * f e meia. O português falado se resolve bem com elas:
 *  - vogais abertas (a, á, â, ã) → a; anteriores (e, é, ê, i, í) → e; arredondadas (o, ó, ô, õ, u, ú) → o
 *  - bilabiais (m, b, p) fecham a boca; labiodentais (f, v) encostam o lábio nos dentes
 *  - o resto das consoantes fica entreaberto (meia), puxando um pouco a vogal seguinte (coarticulação)
 * Pausas maiores que PAUSA_MS fecham a boca; marcações de interpretação ([whispers]…) não mexem nada.
 */
export const FORMAS = ['fechada', 'a', 'e', 'o', 'f', 'meia'] as const
export type Forma = (typeof FORMAS)[number]
export type Pesos = Record<Forma, number>

/** [letra, início ms, fim ms] na ordem do texto enviado à HeyGen. */
export type Letra = [string, number, number]

const PAUSA_MS = 140

export function formaDaLetra(ch: string): Forma | null {
  const c = ch.toLowerCase()
  if ('aáàâã'.includes(c)) return 'a'
  if ('eéêiíy'.includes(c)) return 'e'
  if ('oóôõuú'.includes(c)) return 'o'
  if ('mbp'.includes(c)) return 'fechada'
  if ('fv'.includes(c)) return 'f'
  if (/[a-zç]/.test(c)) return 'meia'
  return null // espaço, pontuação
}

export type Quadro = { t0: number; t1: number; forma: Forma; prox: Forma | null }

/** Linha do tempo de formas (sem as marcações entre colchetes), pronta para consulta por instante. */
export function linhaDoTempo(letras: Letra[]): Quadro[] {
  const falaveis: { forma: Forma; t0: number; t1: number }[] = []
  let dentroDeMarcacao = false
  for (const [ch, t0, t1] of letras) {
    if (ch === '[') { dentroDeMarcacao = true; continue }
    if (ch === ']') { dentroDeMarcacao = false; continue }
    if (dentroDeMarcacao) continue
    const forma = formaDaLetra(ch)
    if (forma) falaveis.push({ forma, t0, t1: Math.max(t1, t0 + 30) })
  }
  const quadros: Quadro[] = []
  for (let i = 0; i < falaveis.length; i++) {
    const atual = falaveis[i]
    const seguinte = falaveis[i + 1]
    // letras repetidas seguidas (ex.: "ss") viram um quadro só
    const ultimo = quadros[quadros.length - 1]
    if (ultimo && ultimo.forma === atual.forma && atual.t0 - ultimo.t1 < 40) { ultimo.t1 = atual.t1; continue }
    quadros.push({ t0: atual.t0, t1: atual.t1, forma: atual.forma, prox: seguinte && seguinte.t0 - atual.t1 < PAUSA_MS ? seguinte.forma : null })
  }
  return quadros
}

const vazio = (): Pesos => ({ fechada: 0, a: 0, e: 0, o: 0, f: 0, meia: 0 })

/**
 * Pesos-alvo de cada forma no instante `ms`. Fora da fala (antes, depois ou numa pausa longa)
 * devolve tudo zero, e a imagem-base (o sorriso do close) aparece.
 */
export function pesosEm(quadros: Quadro[], ms: number): Pesos {
  const p = vazio()
  if (!quadros.length || ms < quadros[0].t0 - 40 || ms > quadros[quadros.length - 1].t1 + 120) return p
  // busca binária do quadro que contém (ou precede) o instante
  let lo = 0
  let hi = quadros.length - 1
  while (lo < hi) {
    const meio = (lo + hi + 1) >> 1
    if (quadros[meio].t0 <= ms) lo = meio
    else hi = meio - 1
  }
  const q = quadros[lo]
  if (ms > q.t1 + PAUSA_MS) { p.fechada = 1; return p } // pausa entre frases: lábios fechados
  if (ms > q.t1) { p.fechada = 0.6; p[q.forma] += 0.4; return p }
  if (q.forma === 'meia' && q.prox && q.prox !== 'meia') {
    // consoante: entreaberta já desenhando a vogal que vem
    const avanco = (ms - q.t0) / Math.max(1, q.t1 - q.t0)
    p.meia = 1 - 0.45 * avanco
    p[q.prox] += 0.45 * avanco
    return p
  }
  if (q.forma === 'o') { p.o = 0.78; p.meia = 0.22; return p } // o bico desenhado é forte: suaviza
  p[q.forma] = 1
  return p
}

/** Aproxima os pesos atuais dos pesos-alvo (mola exponencial): transição suave entre bocas. */
export function suavizar(atual: Pesos, alvo: Pesos, dt: number, velocidade = 26) {
  const k = 1 - Math.exp(-velocidade * dt)
  for (const f of FORMAS) atual[f] += (alvo[f] - atual[f]) * k
  return atual
}

export const pesosVazios = vazio
