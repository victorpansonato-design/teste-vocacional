/**
 * "Toda carreira começou com um sonho": seis histórias em quadrinhos, uma por área principal, com
 * personagens próprios (três mulheres e três homens). São HISTÓRIAS ILUSTRATIVAS — a tela diz isso —
 * e não depoimentos de ex-alunos: quando houver histórias reais (com autorização), elas entram aqui.
 * Para não virar propaganda que promete o que não sabemos, nenhuma fala cita estrutura específica da
 * faculdade; o que se mostra é o caminho comum da área (estágio, prática, projeto da turma).
 *
 * Cada história tem 4 quadros: o sonho (antes), a escolha (a matrícula), a prática (o curso) e o futuro.
 * Arte: public/jogo/historias/<id>/{1..4}.webp (e retrato.webp), no estilo da HQ (docs/pesquisa/direcao-arte-rota.md).
 */
import type { Area } from '../teste/decisoes'

export type Historia = {
  id: string
  nome: string
  /** Área do teste e o curso escolhido (nome exato do catálogo). */
  area: Area
  curso: string
  /** O sonho em uma linha (capa do cartão). */
  sonho: string
  quadros: [string, string, string, string]
}

export const HISTORIAS: Historia[] = [
  {
    id: 'luan', nome: 'Luan', area: 'saude', curso: 'Enfermagem',
    sonho: 'Cuidar do bairro onde cresceu.',
    quadros: [
      'Aos 17, o Luan cuidava da avó todo dia depois da escola.',
      'Aos 18, ele decidiu se matricular em Enfermagem.',
      'No estágio, aprendeu que cuidar também é técnica: medir, registrar, decidir rápido.',
      'O sonho dele: coordenar a unidade de saúde do bairro onde cresceu.',
    ],
  },
  {
    id: 'bianca', nome: 'Bianca', area: 'tecnologia', curso: 'Jogos Digitais',
    sonho: 'Abrir o próprio estúdio de games.',
    quadros: [
      'Aos 16, a Bianca passava a madrugada criando fases pros jogos que amava.',
      'Aos 18, ela decidiu se matricular em Jogos Digitais.',
      'Com a turma, publicou o primeiro jogo. Teve bug, teve correria e teve gente jogando.',
      'O sonho dela: abrir um estúdio de games e contratar quem começou como ela.',
    ],
  },
  {
    id: 'carol', nome: 'Carol', area: 'engenharias', curso: 'Engenharia Civil',
    sonho: 'Construir casas boas que caibam no bolso.',
    quadros: [
      'Aos 17, a Carol desenhava no caderno a casa que a família ainda não tinha.',
      'Aos 18, ela decidiu se matricular em Engenharia Civil.',
      'No laboratório, viu o concreto aguentar o teste de carga. Foi ali que se apaixonou.',
      'O sonho dela: construir casas boas que caibam no bolso de quem mais precisa.',
    ],
  },
  {
    id: 'leonardo', nome: 'Leonardo', area: 'negocios', curso: 'Administração',
    sonho: 'Transformar a lanchonete da mãe numa rede.',
    quadros: [
      'Aos 16, o Leonardo ajudava na lanchonete da mãe e anotava cada venda num caderno.',
      'Aos 18, ele decidiu se matricular em Administração.',
      'Num projeto da faculdade, montou o primeiro plano de negócios de verdade, com números.',
      'O sonho dele: transformar a lanchonete da mãe numa rede com o nome dela.',
    ],
  },
  {
    id: 'julia', nome: 'Júlia', area: 'direito', curso: 'Direito',
    sonho: 'Defender quem não sabe os próprios direitos.',
    quadros: [
      'Aos 17, a Júlia viu um vizinho quase perder a casa por não conhecer os próprios direitos.',
      'Aos 18, ela decidiu se matricular em Direito.',
      'No primeiro júri simulado, tremeu na voz e mesmo assim convenceu a sala.',
      'O sonho dela: ser defensora pública e chegar antes que alguém perca tudo.',
    ],
  },
  {
    id: 'cristiano', nome: 'Cristiano', area: 'comunicacao', curso: 'Publicidade e Propaganda',
    sonho: 'Ter a própria agência criativa.',
    quadros: [
      'Aos 16, o Cristiano editava vídeos no celular pra lojinha do tio.',
      'Aos 18, ele decidiu se matricular em Publicidade e Propaganda.',
      'Num projeto da turma, criou a campanha de uma ONG do bairro. O post rodou a cidade.',
      'O sonho dele: ter a própria agência e contar histórias que fazem as pessoas agirem.',
    ],
  },
]

/** Áreas sem história própria usam a mais próxima. */
const VIZINHA: Partial<Record<Area, Area>> = { educacao: 'comunicacao', humanas: 'direito' }

/** A história da área da pessoa primeiro; depois as das outras áreas que mais combinaram; depois o resto. */
export function historiasPara(areas: Area[]): Historia[] {
  const ordem = areas.map((a) => VIZINHA[a] ?? a)
  const peso = (h: Historia) => { const i = ordem.indexOf(h.area); return i < 0 ? 99 : i }
  return [...HISTORIAS].sort((a, b) => peso(a) - peso(b))
}

export const arteDaHistoria = (id: string, quadro: 1 | 2 | 3 | 4 | 'retrato') => `/jogo/historias/${id}/${quadro}.webp`
