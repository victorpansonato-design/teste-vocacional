/**
 * Falas da HQ: abertura (personagem → oficina → primeira decisão) e jornada pelo prédio.
 *
 * Cada fala é gravada uma vez (scripts/gerar-audios-jogo.mjs) e tocada pronta. As marcações em
 * colchetes (`[whispers]`, `[pause]`…) são instruções de interpretação da HeyGen: são em inglês,
 * não são faladas e saem da legenda. Regras do roteiro valem aqui também: sem gênero para quem
 * joga, sem emoji, frases curtas e faladas ("pra", "tá").
 */
import type { GuiaId } from '@/conversa/roteiro'
import { DECISOES, REACAO_FINAL } from '../teste/decisoes.ts'

export type Voz = 'lia' | 'caio' | 'victor' | GuiaId

export const FALAS_ABERTURA = {
  // introdução (orbe grande, antes da seleção): o mesmo texto do balão, na voz do guia
  'guia.introducao': { voz: 'guia', texto: 'Ao longo da rota, vão aparecer situações e caminhos. Toque no que você teria vontade de experimentar. E aqui não tem resposta certa nem errada.' },
  'avatar.close': { voz: 'avatar', texto: '[whispers] Esse lugar tá fechado há anos… [pause] Então por que a porta tá aberta?' },
  'avatar.escada': { voz: 'avatar', texto: '[curious] Tem luz lá em cima.' },
  'avatar.oficina': { voz: 'avatar', texto: '[lowering their voice] Alguém passou por aqui… e faz pouco tempo.' },
  'guia.surge': { voz: 'guia', texto: 'Fui eu que deixei a porta aberta. Pode chegar.' },
  'guia.desafio': { voz: 'guia', texto: 'A ideia é criar um botão pra pedir ajuda. Por onde você começaria?' },
  'guia.reacao.prototipo': { voz: 'guia', texto: 'Mão na massa! Você gosta de ver a ideia sair do papel e de testar até dar certo.' },
  'guia.reacao.pessoas': { voz: 'guia', texto: 'Boa escuta! Você começa pelas pessoas e só depois pensa na solução.' },
  // fim: o resultado abre com a carteirinha completa (uma frase só, depois o formulário)
  'guia.desbloquear': { voz: 'guia', texto: 'Seu resultado tá pronto! Só falta completar sua carteirinha de jogador.' },
  // camada de jogo nas salas (laboratório, terraço, enfermaria)
  'lab.alarme': { voz: 'guia', texto: 'O protótipo tá disparando! Segura nele pra desligar.' },
  'lab.desarmado': { voz: 'avatar', texto: '[relieved] Ufa, desliguei. [pause] Mas por que isso disparou sozinho?' },
  'lab.investigar': { voz: 'guia', texto: 'Tem três pistas aqui. Toca pra investigar.' },
  'terraco.antena': { voz: 'guia', texto: 'O sinal precisa chegar longe. Gira a antena!' },
  'enfermaria.relogio': { voz: 'guia', texto: 'Respira. O SAMU tá chegando. Escolhe com calma.' },
  // o personagem reage ao entrar em cada sala (só o que vê: nunca puxa para uma das opções)
  'avatar.sala.atelie': { voz: 'avatar', texto: '[curious] Quanta tinta e ferramenta largada aqui…' },
  'avatar.sala.auditorio': { voz: 'avatar', texto: '[whispers] Um palco inteiro… e ninguém na plateia.' },
  'avatar.sala.biblioteca': { voz: 'avatar', texto: '[curious] Livro até o teto. Alguém estudou muito aqui.' },
  'avatar.sala.enfermaria': { voz: 'avatar', texto: '[lowering their voice] Uma enfermaria… ainda tem maca e tudo.' },
  'avatar.sala.terraco': { voz: 'avatar', texto: '[excited] Daqui dá pra ver o bairro inteiro!' },
  'avatar.sala.sala-de-aula': { voz: 'avatar', texto: '[curious] Ainda tem giz no quadro… parece que a aula acabou ontem.' },
  'avatar.predio-aceso': { voz: 'avatar', texto: '[excited] Olha isso… o prédio inteiro aceso!' },
  'avatar.porta': { voz: 'avatar', texto: '[excited] Dona Cida! Cheguei. O botão funcionou!' },
} as const satisfies Record<string, { voz: 'avatar' | 'guia'; texto: string }>

/**
 * Falas da jornada pelo prédio: saem direto das decisões (src/jogo/teste/decisoes.ts), para cada
 * texto existir num lugar só. A oficina usa as falas da abertura (guia.desafio e guia.reacao.*).
 */
const FALAS_JORNADA: Record<string, { voz: 'guia'; texto: string }> = {
  'guia.predio': { voz: 'guia', texto: 'Cada sala desse prédio guarda um pedaço do botão da Dona Cida. Bora acender esse lugar?' },
  ...Object.fromEntries(DECISOES.slice(1).flatMap((d) => [
    [`d.${d.id}.pergunta`, { voz: 'guia' as const, texto: d.pergunta }],
    ...d.opcoes.filter((o) => o.reacao).map((o) => [`o.${o.id}.reacao`, { voz: 'guia' as const, texto: o.reacao }]),
  ])),
  'guia.final': { voz: 'guia', texto: REACAO_FINAL },
  'guia.resultado': { voz: 'guia', texto: 'Agora olha o que as suas escolhas dizem sobre você.' },
}

export const FALAS = { ...FALAS_ABERTURA, ...FALAS_JORNADA } as Record<string, { voz: 'avatar' | 'guia'; texto: string }>

export type ChaveFalaAbertura = keyof typeof FALAS_ABERTURA | `d.${string}.pergunta` | `o.${string}.reacao` | 'guia.predio' | 'guia.final' | 'guia.resultado'

/** Texto da legenda: sem as marcações de interpretação. */
export function legenda(texto: string) {
  return texto.replace(/\[[^\]]+\]\s*/g, '').replace(/\s{2,}/g, ' ').trim()
}

/**
 * Vozes que gravam cada fala: "avatar" é o personagem que a pessoa escolheu (Lia, Caio ou Victor) e
 * "guia" é quem conduziu a conversa (Nina ou Theo).
 */
export function vozesDa(chave: ChaveFalaAbertura): Voz[] {
  return FALAS[chave].voz === 'avatar' ? ['lia', 'caio', 'victor'] : ['nina', 'theo']
}
