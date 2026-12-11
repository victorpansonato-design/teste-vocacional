/**
 * O que acontece em cada sala além da pergunta: o gesto (mecânica), um passo antes da escolha (a
 * antena, o relógio) e a Dona Cida reagindo — inclusive a consequências de salas anteriores.
 * Tudo isto é só camada de jogo: as opções, as fotos e os pesos do diagnóstico não mudam.
 * Falas da Dona Cida: gravadas uma vez na voz dela (src/jogo/salas/falasCida.ts).
 */
import type { Respostas } from '../teste/diagnostico'
import type { ReacaoCida } from './laboratorio'

/** O gesto de cada sala (componentes em ./Mecanicas.tsx). */
export type TipoMecanica = 'colar' | 'projetor' | 'carimbo' | 'quadro'

export type ExtraDaSala = {
  mecanica?: TipoMecanica
  /** Antes da escolha: girar a antena (terraço). */
  antena?: boolean
  /** Segundos no relógio da emergência (enfermaria). Sem penalidade: ao zerar, só acalma. */
  relogio?: number
}

export const EXTRAS: Record<string, ExtraDaSala> = {
  atelie: { mecanica: 'colar' },
  auditorio: { mecanica: 'projetor' },
  biblioteca: { mecanica: 'carimbo' },
  enfermaria: { relogio: 12 },
  terraco: { antena: true },
  'sala-de-aula': { mecanica: 'quadro' },
}

/** Caio e Victor, "o"; Lia, "a" (a Dona Cida fala com o personagem). */
const fem = (nome: string) => nome === 'Lia'

/** A Dona Cida antes da escolha: lembra o que você fez antes (consequência). */
export function cidaAntes(sala: string, respostas: Respostas, nome: string): ReacaoCida | null {
  if (sala === 'atelie') {
    const lab = respostas.laboratorio?.[0]
    const fala = lab === 'd2-ligar'
      ? `${nome}! Foi você que me ligou de madrugada, né? Tô te devendo essa.`
      : lab === 'd2-grafico'
        ? `Fiquei sabendo que você achou até o horário dos disparos. Que cabeça, ${nome}!`
        : `Me contaram que você abriu e mediu o botão inteirinho. Capricha nesse agora, ${fem(nome) ? 'menina' : 'menino'}!`
    return { expressao: 'neutra', ligacao: false, falas: [fala, 'Só não quero nada com cara de hospital, viu?'] }
  }
  return null
}

const DEPOIS: Record<string, { expressao: ReacaoCida['expressao']; fala: string }> = {
  'd3-bonito': { expressao: 'aliviada', fala: 'Parece uma joia! Vou usar até pra ir à missa.' },
  'd3-resistente': { expressao: 'aliviada', fala: 'Aguenta até o meu banho? Então nunca mais tiro do pescoço.' },
  'd3-tremula': { expressao: 'aliviada', fala: 'Botão grandão, do jeitinho que a minha mão consegue. Obrigada por pensar nisso.' },
  'd4-parcerias': { expressao: 'aliviada', fala: 'Uma empresa vai ajudar? Vou contar pro grupo inteiro da igreja!' },
  'd4-orcamento': { expressao: 'neutra', fala: 'Com as contas no papel, ninguém passa a perna na gente. Gostei.' },
  'd4-video': { expressao: 'sem-graca', fala: 'Eu vou aparecer no vídeo? Deixa eu passar um batom primeiro!' },
  'd5-lei': { expressao: 'aliviada', fala: 'Que bom saber que tem lei protegendo a gente. Fico mais tranquila.' },
  'd5-post': { expressao: 'aliviada', fala: 'Agora até a vizinha da frente entendeu que ele não grava nada.' },
  'd5-permissao': { expressao: 'aliviada', fala: 'Então ele só escuta quando eu apertar? Assim eu confio.' },
  'd6-cuidar': { expressao: 'aliviada', fala: 'Você ficou do meu lado o tempo todo. Isso eu não esqueço.' },
  'd6-samu': { expressao: 'aliviada', fala: 'Quando o SAMU chegou, tava tudo pronto: remédio, documento e portão aberto.' },
  'd6-causa': { expressao: 'sem-graca', fala: 'Era o tapete da cozinha, né? Já mandei o meu neto tirar.' },
  'd7-antenas': { expressao: 'aliviada', fala: 'Até lá na rua de cima o botão funciona? Que beleza!' },
  'd7-app': { expressao: 'aliviada', fala: 'Meu neto instalou o app. Agora ele fica sabendo na hora que eu aperto.' },
  'd7-voluntarios': { expressao: 'aliviada', fala: 'Vizinho de plantão pra me ajudar? Me sinto em família.' },
  'd8-aula': { expressao: 'aliviada', fala: 'Fui na aula e aprendi tudo. Agora sou eu que ensino as minhas amigas!' },
  'd8-manual': { expressao: 'aliviada', fala: 'O manual tem desenho grande. Consigo ler até sem óculos!' },
  'd8-agentes': { expressao: 'aliviada', fala: 'A agente de saúde que passa aqui já sabe usar o botão. Ufa.' },
}

/** A Dona Cida depois da escolha (uma fala curta: o ritmo não pode pesar). */
export function cidaDepois(opcao: string): ReacaoCida | null {
  const d = DEPOIS[opcao]
  return d ? { expressao: d.expressao, ligacao: false, falas: [d.fala] } : null
}

/** No dia seguinte, na casa dela, antes do teste do botão. */
export const CIDA_COMBINADO = 'Combinado: eu aperto, e a gente vê se a ajuda chega.'

/** O teste combinado na casa da Dona Cida: quem recebe o chamado depende do terraço. */
export function quemRecebe(respostas: Respostas) {
  const t = respostas.terraco?.[0]
  if (t === 'd7-app') return 'O app avisou o neto dela na mesma hora.'
  if (t === 'd7-antenas') return 'O sinal atravessou o bairro inteiro pelas antenas.'
  return 'Os voluntários de plantão receberam o chamado.'
}

/**
 * O agradecimento lembra duas escolhas suas (o pingente do ateliê e como o bairro aprendeu). Cada
 * frase é um balão: assim cada uma é gravada uma vez, sem multiplicar as combinações.
 */
export function agradecimento(respostas: Respostas, nome: string): string[] {
  const pingente = { 'd3-bonito': 'Esse pingente parece joia, nem tiro mais.', 'd3-resistente': 'Esse pingente aguenta tudo, até o meu banho.', 'd3-tremula': 'Esse botão grandão eu aperto até com a mão tremendo.' }[respostas.atelie?.[0] ?? ''] ?? 'Esse botão é a minha segurança agora.'
  const ensino = { 'd8-aula': 'E como eu fui na aula, sei usar sozinha.', 'd8-manual': 'E o manual tá colado na geladeira.', 'd8-agentes': 'E a agente de saúde já me ensinou tudo.' }[respostas['sala-de-aula']?.[0] ?? ''] ?? ''
  return [pingente, ensino, `Obrigada, ${nome}. Vocês acenderam aquele prédio inteiro por mim.`].filter(Boolean)
}
