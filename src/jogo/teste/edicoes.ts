/**
 * As duas edições do teste: a do Prédio (o jogo da Dona Cida) e a rápida (Uni por um dia, /uni).
 * O catálogo, o diagnóstico e a tela de resultado são os mesmos; mudam só as perguntas.
 */
import { PERGUNTAS } from '@/uni/perguntas'
import { DECISOES, type Decisao } from './decisoes'

export type EdicaoId = 'predio' | 'uni'

/** As perguntas de cada edição, no formato do diagnóstico (a sala só existe no Prédio). */
const DA_UNI: Decisao[] = PERGUNTAS.map((p) => ({ ...p, sala: 'janela' as const }))

export const decisoesDa = (edicao: EdicaoId = 'predio'): Decisao[] => (edicao === 'uni' ? DA_UNI : DECISOES)
