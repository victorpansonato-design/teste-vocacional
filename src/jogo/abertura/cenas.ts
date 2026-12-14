/**
 * Roteiro visual da abertura: os quadros (arte original, inteira), onde ficam os pontos clicáveis
 * e para onde a câmera olha. Tudo em fração da arte (0..1), medido nas imagens finais.
 */
import type { PersonagemId } from '../EscolhaPersonagem'
import arteGerada from './arte.gerada.json'
import type { Arte, Camera } from './camera'
import type { ArtePiscada } from './Piscada'
import type { SalaId } from '../teste/decisoes'

type PlanoDoPersonagem = 'close' | 'chegada' | 'puxador' | 'escada' | 'oficina'
export type SalaDaJornada = Exclude<SalaId, 'oficina' | 'janela'>
type Extra = 'mapa' | 'mapa-aceso' | 'terraco-noite' | 'predio-aceso'
/** Quadros da abertura, as salas da jornada (abandonada e acesa) e as imagens de passagem. */
export type PlanoId = PlanoDoPersonagem | 'prototipo' | 'escuta' | `sala:${SalaDaJornada}` | `acesa:${SalaDaJornada}` | Extra
type Tamanho = { w: number; h: number }

/** Gerado por scripts/preparar-arte-abertura.py: só entra quem tem todos os quadros prontos. */
type Ponto = { x: number; y: number }
type Retangulo = { x: number; y: number; w: number; h: number }
const arte = arteGerada as unknown as {
  personagens: Partial<Record<PersonagemId, { planos: Record<PlanoDoPersonagem, Tamanho>; piscada: ArtePiscada | null }>>
  comuns: Record<'prototipo' | 'escuta', Tamanho>
  salas: {
    salas: Record<SalaDaJornada, { abandonada: Tamanho; acesa: Tamanho; objetos: Record<string, Ponto>; provisoria: boolean }>
    mapa: Tamanho & { salas: Partial<Record<SalaId, Retangulo>>; provisoria: boolean }
  } & Record<Exclude<Extra, 'mapa'>, Tamanho & { provisoria: boolean }>
}

export const SALAS_DA_JORNADA = Object.keys(arte.salas.salas) as SalaDaJornada[]

/** Onde ficam os objetos das opções numa sala (medidos na arte; sem medida, esquerda/centro/direita). */
export function objetosDa(sala: SalaDaJornada, ids: string[]): Record<string, Ponto> {
  const medidos = arte.salas.salas[sala]?.objetos ?? {}
  return Object.fromEntries(ids.map((id, i) => [id, medidos[id] ?? { x: [0.24, 0.5, 0.76][i] ?? 0.5, y: 0.56 }]))
}

/** Retângulo de cada sala no mapa do prédio (fração da imagem). */
export const salasNoMapa = () => arte.salas.mapa.salas
export const posicaoDoSapo = (sala: SalaDaJornada): Ponto | null => arte.salas.salas[sala]?.objetos?.sapo ?? null

export const NOMES: Record<PersonagemId, string> = { caio: 'Caio', lia: 'Lia', victor: 'Victor' }

export const temAbertura = (p: PersonagemId) => !!arte.personagens[p]

/** Quadros da abertura de um personagem (os insertos sem personagem são comuns a todos). */
export function artesDe(p: PersonagemId): Record<PlanoId, Arte> {
  const meus = arte.personagens[p] ?? arte.personagens.lia!
  const dono = arte.personagens[p] ? p : 'lia'
  return {
    ...(Object.fromEntries(Object.entries(meus.planos).map(([id, t]) => [id, { src: `/jogo/abertura/${dono}/${id}.webp`, ...t }])) as Record<PlanoDoPersonagem, Arte>),
    prototipo: { src: '/jogo/abertura/comum/prototipo.webp', ...arte.comuns.prototipo },
    escuta: { src: '/jogo/abertura/comum/escuta.webp', ...arte.comuns.escuta },
    ...(Object.fromEntries(SALAS_DA_JORNADA.flatMap((s) => [
      [`sala:${s}`, { src: `/jogo/abertura/salas/${s}-abandonada.webp`, ...arte.salas.salas[s].abandonada }],
      [`acesa:${s}`, { src: `/jogo/abertura/salas/${s}-acesa.webp`, ...arte.salas.salas[s].acesa }],
    ])) as Record<`sala:${SalaDaJornada}` | `acesa:${SalaDaJornada}`, Arte>),
    ...(Object.fromEntries((['mapa', 'mapa-aceso', 'terraco-noite', 'predio-aceso'] as const).map((e) => [e, { src: `/jogo/abertura/salas/${e}.webp`, w: arte.salas[e].w, h: arte.salas[e].h }])) as Record<Extra, Arte>),
  }
}

export const piscadaDe = (p: PersonagemId) => arte.personagens[p]?.piscada ?? null

/** Ponto de toque preso à arte. `opcao`: a opção da decisão que esse objeto representa. */
export type Alvo = { plano: PlanoId; x: number; y: number; rotulo: string; dica: string; opcao?: string; /** pista já investigada */ visto?: boolean }

/** Pontos de toque (no centro do objeto) e enquadramentos de cada momento. */
export const CENA = {
  close: {
    inicio: { x: 0.53, y: 0.4, z: 1.04 },
    fim: { x: 0.55, y: 0.42, z: 1.14 },
  },
  chegada: {
    rosto: { x: 0.74, y: 0.37, z: 2.1 },
    geral: { x: 0.52, y: 0.52, z: 1 },
    porta: { plano: 'chegada', x: 0.37, y: 0.56, rotulo: 'Entrar', dica: 'Toque na porta' } satisfies Alvo,
    naPorta: { x: 0.37, y: 0.55, z: 2.3 },
    /** a caminhada até a porta: aproxima sem colar (o corte para o close acontece no meio do passo) */
    andando: { x: 0.36, y: 0.56, z: 1.75 },
  },
  puxador: {
    chegada: { x: 0.5, y: 0.5, z: 1.25 },
    pronto: { x: 0.47, y: 0.5, z: 1 },
    alca: { plano: 'puxador', x: 0.41, y: 0.45, rotulo: 'Abrir', dica: 'Puxe a porta' } satisfies Alvo,
    abrindo: { x: 0.33, y: 0.5, z: 1.1 },
    fresta: { x: 0.12, y: 0.58, z: 2.7 },
    /** o close entra já no quadro "pronto" e só encosta um pouco (sempre para a frente) */
    encosta: { x: 0.45, y: 0.5, z: 1.07 },
  },
  escada: {
    chegada: { x: 0.52, y: 0.66, z: 1.75 },
    geral: { x: 0.5, y: 0.5, z: 1 },
    /** saindo do escuro da fresta: já dentro do hall, olhando para a luz lá em cima */
    entra: { x: 0.5, y: 0.62, z: 1.02 },
    olha: { x: 0.55, y: 0.46, z: 1.12 },
    porta: { plano: 'escada', x: 0.9, y: 0.34, rotulo: 'Subir', dica: 'Suba até a luz' } satisfies Alvo,
    subindo: { x: 0.88, y: 0.34, z: 2.6 },
  },
  oficina: {
    chegada: { x: 0.46, y: 0.47, z: 1.5 },
    geral: { x: 0.5, y: 0.5, z: 1 },
    observa: { x: 0.36, y: 0.5, z: 1.1 },
    bancadaPrototipo: { x: 0.2, y: 0.5, z: 1.9 },
    bancadaEscuta: { x: 0.76, y: 0.5, z: 1.9 },
    alvoPrototipo: { plano: 'oficina', x: 0.235, y: 0.5, rotulo: 'Montar e testar', dica: '' } satisfies Alvo,
    alvoEscuta: { plano: 'oficina', x: 0.74, y: 0.49, rotulo: 'Ouvir quem vai usar', dica: '' } satisfies Alvo,
  },
  prototipo: {
    inicio: { x: 0.47, y: 0.47, z: 1.12 },
    fim: { x: 0.41, y: 0.45, z: 1.34 },
    /** LED do protótipo (acende no inserto). */
    led: { x: 0.39, y: 0.445 } as { x: number; y: number } | null,
  },
  escuta: {
    inicio: { x: 0.55, y: 0.55, z: 1.08 },
    fim: { x: 0.6, y: 0.6, z: 1.22 },
  },
} as const satisfies Partial<Record<PlanoId, Record<string, Camera | Alvo | { x: number; y: number } | null>>>
