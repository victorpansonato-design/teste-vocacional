import { DECISOES } from '../jogo/teste/decisoes.ts'

const ambientesValidos = new Set(DECISOES.find((d) => d.id === 'janela')?.opcoes.map((o) => o.id))

export type ResultadoAltitude = {
  id: string
  em: string
  respostas: number[]
  coroas: number
  melhor: number
  manobras: number
  metas: number
  extras: number[]
  ambientes: string[]
  somenteEscolhas?: true
}

export const idAltitude = (id: unknown): id is string =>
  typeof id === 'string' && /^altitude-[a-z0-9][a-z0-9-]{0,79}$/i.test(id)

const inteiro = (valor: unknown, max: number): valor is number =>
  typeof valor === 'number' && Number.isInteger(valor) && valor >= 0 && valor <= max

function indices(v: unknown, min: number, max: number): v is number[] {
  return Array.isArray(v) && v.length >= min && v.length <= max && Array.from(v).every((i) => inteiro(i, 2))
}

function instanteIso(em: unknown): em is string {
  if (
    typeof em !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(em) ||
    !Number.isFinite(Date.parse(em))
  )
    return false
  // Date.parse normaliza dias inexistentes, por exemplo 30 de fevereiro.
  const dia = em.slice(0, 10)
  return new Date(dia).toISOString().startsWith(dia)
}

// O mesmo filtro vale para postMessage e para a leitura do aparelho.
export function validarAltitude(dados: unknown): ResultadoAltitude | null {
  if (!dados || typeof dados !== 'object') return null
  const { id, em, respostas, coroas, melhor, manobras, metas, extras, ambientes, somenteEscolhas } =
    dados as Partial<ResultadoAltitude>
  if (
    !idAltitude(id) ||
    !instanteIso(em) ||
    !indices(respostas, 8, 8) ||
    !indices(extras, 0, 4) ||
    !inteiro(coroas, 120) ||
    !inteiro(melhor, 120) ||
    !inteiro(manobras, 3) ||
    !inteiro(metas, 3) ||
    melhor > coroas ||
    (somenteEscolhas !== undefined && (somenteEscolhas !== true || coroas + manobras + metas > 0)) ||
    !Array.isArray(ambientes) ||
    ambientes.length > 2 ||
    new Set(ambientes).size !== ambientes.length ||
    !Array.from(ambientes).every((a) => ambientesValidos.has(a))
  )
    return null
  const resultado = { id, em, respostas, coroas, melhor, manobras, metas, extras, ambientes }
  return somenteEscolhas ? { ...resultado, somenteEscolhas } : resultado
}
