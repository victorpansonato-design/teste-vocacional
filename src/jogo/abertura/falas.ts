/**
 * Falas da abertura da HQ (Lia → oficina → primeira decisão).
 *
 * Cada fala é gravada uma vez (scripts/gerar-audios-jogo.mjs) e tocada pronta. As marcações em
 * colchetes (`[whispers]`, `[pause]`…) são instruções de interpretação da HeyGen: são em inglês,
 * não são faladas e saem da legenda. Regras do roteiro valem aqui também: sem gênero para quem
 * joga, sem emoji, frases curtas e faladas ("pra", "tá").
 */
import type { GuiaId } from '@/conversa/roteiro'

export type Voz = 'lia' | GuiaId

export const FALAS_ABERTURA = {
  // introdução (orbe grande, antes da seleção): o mesmo texto do balão, na voz do guia
  'guia.introducao': { voz: 'guia', texto: 'Ao longo da rota, vão aparecer situações e caminhos. Toque no que você teria vontade de experimentar. E aqui não tem resposta certa nem errada.' },
  'lia.close': { voz: 'lia', texto: '[whispers] Esse lugar tá fechado há anos… [pause] Então por que a porta tá aberta?' },
  'lia.escada': { voz: 'lia', texto: '[curious] Tem luz lá em cima.' },
  'lia.oficina': { voz: 'lia', texto: '[lowering their voice] Alguém passou por aqui… e faz pouco tempo.' },
  'guia.surge': { voz: 'guia', texto: 'Fui eu que deixei a porta aberta. Pode chegar.' },
  'guia.desafio': { voz: 'guia', texto: 'A ideia é criar um botão pra pedir ajuda. Por onde você começaria?' },
  'guia.reacao.prototipo': { voz: 'guia', texto: 'Mão na massa! Você gosta de ver a ideia sair do papel e de testar até dar certo.' },
  'guia.reacao.pessoas': { voz: 'guia', texto: 'Boa escuta! Você começa pelas pessoas e só depois pensa na solução.' },
} as const satisfies Record<string, { voz: 'lia' | 'guia'; texto: string }>

export type ChaveFalaAbertura = keyof typeof FALAS_ABERTURA

/** Texto da legenda: sem as marcações de interpretação. */
export function legenda(texto: string) {
  return texto.replace(/\[[^\]]+\]\s*/g, '').replace(/\s{2,}/g, ' ').trim()
}

/** Vozes que gravam cada fala ("guia" vira a voz de quem a pessoa escolheu: Nina ou Theo). */
export function vozesDa(chave: ChaveFalaAbertura): Voz[] {
  return FALAS_ABERTURA[chave].voz === 'lia' ? ['lia'] : ['nina', 'theo']
}
