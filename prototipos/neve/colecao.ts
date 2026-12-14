import { choices, gems } from './run.ts'

type Recorde = { score: number; best: number }
const chave = 'altitude.colecao.v1'
const vazia = () => choices.map((): Recorde | null => null)
let memoria = vazia()
let temporaria = false

function valido(score: number, best: number) {
  return Number.isInteger(score) && score >= 0 && score <= gems.length &&
    Number.isInteger(best) && best >= 0 && best <= score
}

function decodificar(raw: string | null) {
  if (!raw) return vazia()
  try {
    const dados = JSON.parse(raw)
    if (Array.isArray(dados)) return choices.map((_, i) => {
      const item = dados[i]
      return item && valido(item.score, item.best) ? { score: item.score, best: item.best } : null
    })
  } catch { /* Um registro inválido não impede a próxima conquista. */ }
  return vazia()
}

export function lerColecao() {
  if (!temporaria) {
    try {
      memoria = decodificar(localStorage.getItem(chave))
    } catch {
      temporaria = true
    }
  }
  return { recordes: memoria, temporaria }
}

export function registrarConquista(pick: number, score: number, best: number) {
  if (!Number.isInteger(pick) || !choices[pick] || !valido(score, best)) return
  const { recordes } = lerColecao()
  const anterior = recordes[pick]
  recordes[pick] = {
    score: Math.max(score, anterior?.score ?? 0),
    best: Math.max(best, anterior?.best ?? 0),
  }
  if (!temporaria) {
    try {
      localStorage.setItem(chave, JSON.stringify(recordes))
    } catch {
      temporaria = true
    }
  }
}

export function apagarHistorico() {
  memoria = vazia()
  try {
    localStorage.removeItem(chave)
    temporaria = false
    return true
  } catch {
    temporaria = true
    return false
  }
}
