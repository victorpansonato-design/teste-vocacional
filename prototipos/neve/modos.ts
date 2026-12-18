import { clamp } from './run.ts'
import type { Trecho } from './travessia.ts'
import { decisoes } from './interesses.ts'

export type Modo = 'casual' | 'desafio' | 'assistida'

// A mesma simulação de neve recebe a direção de um piloto que olha à frente.
// A assistência não teletransporta a Lia nem atribui pontos fora da pista.
export function pilotoAutomatico(r: Trecho) {
  if (r.flying || r.waiting) return 0
  const proxima = r.coins.find((c) => c.s >= r.s + 5 && !c.got)
  const alvo = proxima?.x ?? 0
  return clamp((alvo - r.offset) * 0.68 - r.velocity * 0.1, -1, 1)
}

export const ecos = [
  ['Lanternas na ponte', 'Projeções no céu', 'A turma acendeu a vila'],
  ['Sinal limpo no rádio', 'Vozes da vila no ar', 'Programação no ar'],
  ['Passeio gravado', 'Visitas organizadas', 'Guias a postos'],
  ['Equipe em sintonia', 'Reflexos na gruta', 'Refletores acesos'],
  ['Turma no caminho', 'Rádios conectados', 'Kits prontos'],
  ['Festa dentro do orçamento', 'Parcerias fechadas', 'Vento monitorado'],
  ['Órbita traçada', 'Cometa em foco', 'Antena ligada'],
  ['Visitantes acolhidos', 'Equipe reunida', 'Ilustrações no cais'],
]

const chave = 'altitude.leitura.v1'
export function lerTexto(): number[] {
  try {
    const dados = JSON.parse(localStorage.getItem(chave) ?? '[]')
    if (
      Array.isArray(dados) &&
      dados.length < decisoes.length &&
      dados.every((i) => Number.isInteger(i) && i >= 0 && i < 3)
    )
      return dados
  } catch {
    /* O modo leitura também funciona sem armazenamento. */
  }
  return []
}
export function salvarTexto(respostas: number[]): boolean {
  try {
    if (!respostas.length || respostas.length === decisoes.length) localStorage.removeItem(chave)
    else localStorage.setItem(chave, JSON.stringify(respostas))
    return true
  } catch {
    return false
  }
}

export function narrar(indice: number) {
  if (!window.speechSynthesis) return
  speechSynthesis.cancel()
  const d = decisoes[indice]
  const fala = new SpeechSynthesisUtterance(
    [d.pergunta, ...d.opcoes.map((o, i) => i + 1 + '. ' + o.texto)].join('. '),
  )
  fala.lang = 'pt-BR'
  fala.rate = 0.95
  speechSynthesis.speak(fala)
}
