/**
 * Todas as falas que a Dona Cida pode dizer, para gravar uma vez na voz dela
 * (scripts/gerar-audios-jogo.mjs). As falas saem das próprias funções do jogo, com todas as
 * entradas possíveis (personagem e escolhas), então texto novo não fica sem voz por esquecimento.
 * No jogo, cada balão procura a gravação pelo próprio texto (manifesto da voz "cida").
 */
import { DECISOES } from '../teste/decisoes.ts'
import { CIDA_JANELA, CIDA_LIGA, reacaoDaCida, type ReacaoCida } from './laboratorio.ts'
import { agradecimento, CIDA_COMBINADO, cidaAntes, cidaDepois } from './salas.ts'

const NOMES = ['Caio', 'Lia', 'Victor']
const opcoes = (sala: string) => DECISOES.find((d) => d.id === sala)?.opcoes.map((o) => o.id) ?? []

/** Marcação de interpretação da HeyGen por expressão (não é falada nem aparece na legenda). */
const TOM: Record<ReacaoCida['expressao'], string> = { neutra: '', preocupada: '[worried] ', 'sem-graca': '[embarrassed] ', aliviada: '[warmly] ' }

export type FalaCida = { texto: string; tom: string }

export function todasAsFalasDaCida(): FalaCida[] {
  const reacoes: ReacaoCida[] = [CIDA_LIGA(), { expressao: 'neutra', ligacao: false, falas: [CIDA_COMBINADO] }]
  for (const nome of NOMES) {
    reacoes.push(CIDA_JANELA(nome))
    for (const o of opcoes('laboratorio')) {
      reacoes.push(reacaoDaCida(o, nome))
      const antes = cidaAntes('atelie', { laboratorio: [o] }, nome)
      if (antes) reacoes.push(antes)
    }
    for (const a of [...opcoes('atelie'), '']) for (const s of [...opcoes('sala-de-aula'), '']) {
      reacoes.push({ expressao: 'aliviada', ligacao: false, falas: agradecimento({ atelie: [a], 'sala-de-aula': [s] }, nome) })
    }
  }
  for (const d of DECISOES) for (const o of d.opcoes) {
    const r = cidaDepois(o.id)
    if (r) reacoes.push(r)
  }
  const vistas = new Map<string, FalaCida>()
  for (const r of reacoes) for (const texto of r.falas) if (!vistas.has(texto)) vistas.set(texto, { texto, tom: TOM[r.expressao] })
  return [...vistas.values()]
}
