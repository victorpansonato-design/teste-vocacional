import type { GuiaId } from '@/conversa/roteiro'
import { validarAltitude, type ResultadoAltitude } from './formatoAltitude'
import { lerResultados, type ResultadoSalvo } from './salvo'

export { idAltitude, validarAltitude, type ResultadoAltitude } from './formatoAltitude'

// Índices da neve nunca entram no diagnóstico, na retomada ou nos convites da HQ.
const CHAVE = 'tv-anchieta:resultados-altitude:v1'

type Descida = { jogo: 'altitude'; guia: GuiaId; resultado: ResultadoAltitude }
export type EntradaHistorico = Descida | { jogo: 'predio'; resultado: ResultadoSalvo }

function lerDescidas(): Descida[] {
  const texto = localStorage.getItem(CHAVE)
  if (texto === null) return []
  let dados: unknown
  try {
    dados = JSON.parse(texto)
  } catch {
    // Uma gravação ilegível não deve bloquear todas as próximas descidas.
    return []
  }
  if (!Array.isArray(dados)) return []
  const descidas: Descida[] = []
  for (const item of dados) {
    const resultado = validarAltitude(item?.resultado)
    const guia = item?.guia
    if (resultado && (guia === 'nina' || guia === 'theo'))
      descidas.push({ jogo: 'altitude', guia, resultado })
  }
  return descidas
}

const recentes = (a: EntradaHistorico, b: EntradaHistorico) =>
  Date.parse(b.resultado.em) - Date.parse(a.resultado.em)

export function salvarAltitude(dados: unknown, guia: GuiaId): boolean {
  const resultado = validarAltitude(dados)
  if (!resultado) return false
  try {
    const lista = lerDescidas().filter((d) => d.resultado.id !== resultado.id)
    lista.unshift({ jogo: 'altitude', guia, resultado })
    // Aprofundar uma descida antiga não altera sua data nem apaga resultados do prédio.
    const manter = lista.sort(recentes).slice(0, 20)
    if (!manter.some((d) => d.resultado.id === resultado.id)) return false
    localStorage.setItem(CHAVE, JSON.stringify(manter))
    return true
  } catch {
    return false
  }
}

export function lerHistorico(): EntradaHistorico[] {
  const lista: EntradaHistorico[] = lerResultados()
    .filter((r) => Number.isFinite(Date.parse(r.em)))
    .map((resultado) => ({ jogo: 'predio', resultado }))
  try {
    lista.push(...lerDescidas())
  } catch {
    /* a HQ permanece disponível sem a neve */
  }
  return lista.sort(recentes)
}
