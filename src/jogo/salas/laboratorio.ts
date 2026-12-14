/**
 * Laboratório jogável (fatia vertical). Roteiro:
 * 1. O protótipo dispara na sala: alarme, luz vermelha, tela tremendo. Segurar o protótipo desliga.
 * 2. Três pistas na sala (toque para investigar, zoom em close-up). Investigar é livre e NÃO pontua:
 *    a medição continua sendo a decisão "o que você faz primeiro?", com as mesmas opções e pesos.
 * 3. A escolha (fotos reais ou o próprio objeto), a sala acende, a ficha sobe e o item entra.
 * 4. A Dona Cida aparece. Cada caminho revela a MESMA verdade por um ângulo diferente (ela apertou o
 *    botão dormindo, com o colar) — a consequência da escolha é o jeito como você descobre isso.
 * As falas do guia e do personagem são gravadas (src/jogo/abertura/falas.ts).
 */
export type Pista = { id: 'multimetro' | 'registros' | 'telefone'; opcao: string; rotulo: string; x: number; y: number; zoom: { x: number; y: number; z: number }; imagem: string; titulo: string; texto: string }

export const PISTAS: Pista[] = [
  {
    id: 'multimetro', opcao: 'd2-medir', rotulo: 'Protótipo', x: 0.21, y: 0.49,
    zoom: { x: 0.2, y: 0.5, z: 2.6 },
    imagem: '/jogo/abertura/salas/laboratorio-pista-multimetro.webp',
    titulo: 'O protótipo',
    texto: 'O multímetro oscila entre 0 e 0,4 volt. E o botão afunda com quase nada de força.',
  },
  {
    id: 'registros', opcao: 'd2-grafico', rotulo: 'Fita de registros', x: 0.54, y: 0.49,
    zoom: { x: 0.54, y: 0.5, z: 2.4 },
    imagem: '/jogo/abertura/salas/laboratorio-pista-registros.webp',
    titulo: 'A fita de registros',
    texto: 'Três disparos: 2h58, 3h04 e 3h11. Sempre de madrugada, um atrás do outro.',
  },
  {
    id: 'telefone', opcao: 'd2-ligar', rotulo: 'Telefone', x: 0.85, y: 0.51,
    zoom: { x: 0.84, y: 0.52, z: 2.6 },
    imagem: '/jogo/abertura/salas/laboratorio-pista-telefone.webp',
    titulo: 'O telefone',
    texto: '1 recado novo, 3h15: “É a Cida… acho que fiz besteira com esse botão.”',
  },
]

/** O protótipo (onde se segura para desligar o alarme). */
export const PROTOTIPO = { x: 0.17, y: 0.46 }

export type ReacaoCida = {
  expressao: 'neutra' | 'preocupada' | 'aliviada' | 'sem-graca'
  ligacao: boolean
  falas: string[]
  /** Quadro grande de HQ no lugar do retrato (ex.: a Dona Cida na janela). */
  imagem?: string
}

/** A abertura: a Dona Cida aparece antes da primeira escolha (a missão vem antes do teste). */
export const CIDA_JANELA = (nome: string): ReacaoCida => ({
  expressao: 'neutra', ligacao: false, imagem: '/jogo/abertura/comum/cida-janela.webp',
  falas: [`Ô, ${nome === 'Lia' ? 'menina' : 'menino'}! Esse prédio tá abandonado faz anos…`, 'Mas ontem eu vi uma luz acesa lá em cima.'],
})
export const CIDA_LIGA = (): ReacaoCida => ({
  expressao: 'preocupada', ligacao: true,
  falas: ['Oi, é a Cida, a vizinha aqui do lado. Semana passada eu caí na cozinha…', 'Fiquei duas horas no chão. O celular tava em cima da mesa.', 'Se tivesse um botão aqui no pescoço, eu chamava alguém na hora.'],
})

/** A Dona Cida em cena: o que ela diz depende do caminho que você escolheu. */
export function reacaoDaCida(opcao: string, nome: string): ReacaoCida {
  if (opcao === 'd2-ligar') return {
    expressao: 'sem-graca', ligacao: true,
    falas: [`Ai, ${nome}… fui eu! Virei na cama e o colar apertou o botão. Três vezes!`, 'Ainda bem que você me ligou. Achei que tinha quebrado tudo.'],
  }
  if (opcao === 'd2-grafico') return {
    expressao: 'preocupada', ligacao: false,
    falas: ['Três da manhã? É bem a hora que eu viro na cama…', 'Será que fui eu que apertei dormindo? Que vergonha!'],
  }
  return {
    expressao: 'sem-graca', ligacao: false,
    falas: ['Esse botão afunda com qualquer coisinha, é? Então já sei…', 'Dormi com o colar e apertei sem querer. Precisa de um que não dispare à toa!'],
  }
}

/** A descoberta que segue com o jogador (aparece no ateliê e na ficha). */
export const DESCOBERTA_LAB = 'O botão dispara sozinho quando a Dona Cida dorme de colar.'
