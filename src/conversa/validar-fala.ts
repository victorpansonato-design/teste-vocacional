/**
 * O servidor de voz só aceita falas DINÂMICAS do roteiro, com as variáveis preenchidas por valores plausíveis.
 * Assim ninguém usa o endpoint para gerar áudio de texto arbitrário (e gastar créditos da HeyGen).
 */
import { GUIAS, ROTEIRO, type GuiaId } from './roteiro.ts'

const VARIAVEIS: Record<string, string> = {
  nome: String.raw`[\p{L}'’\-]{2,20}`,
  nome_completo: String.raw`[\p{L}'’\- ]{2,80}`,
  cidade: String.raw`[\p{L}'’\- ]{2,60}`,
  email: String.raw`[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9.\-]{1,100}\.[A-Za-z]{2,24}`,
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const MODELOS: RegExp[] = (() => {
  const modelos = new Set<string>()
  for (const falas of Object.values(ROTEIRO) as (string[] | Record<GuiaId, string[]>)[]) {
    const listas = Array.isArray(falas) ? [falas] : (Object.keys(GUIAS) as GuiaId[]).map((g) => falas[g])
    for (const lista of listas) for (const t of lista) if (/\{\w+\}/.test(t)) modelos.add(t)
  }
  return [...modelos].map((m) => {
    const partes = m.split(/\{(\w+)\}/)
    const re = partes.map((p, i) => (i % 2 ? VARIAVEIS[p] ?? '(?!)' : escapar(p))).join('')
    return new RegExp(`^${re}$`, 'u')
  })
})()

export function validarFalaDinamica(texto: string) {
  return typeof texto === 'string' && texto.length > 0 && texto.length <= 220 && MODELOS.some((r) => r.test(texto))
}
