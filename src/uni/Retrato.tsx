import type { CSSProperties } from 'react'
import type { PersonagemId } from '@/jogo/EscolhaPersonagem'

/** Largura ÷ altura do quadro de cada personagem na prancha da seleção. */
const PROPORCAO: Record<PersonagemId, number> = { caio: 1.7054, lia: 1.7087, victor: 1.6347 }

/**
 * O quadro do personagem já com a moldura, idêntico ao da seleção (mesmas classes, mesmo recorte). Serve
 * para ele sair da seleção e pousar no topo das perguntas sem nenhuma troca visível.
 */
export function Retrato({ personagem, style }: { personagem: PersonagemId; style?: CSSProperties }) {
  return (
    <span className="uni-retrato" style={{ aspectRatio: PROPORCAO[personagem], ...style }} aria-hidden="true">
      <span className="escolha-hq-quadro" data-avatar={personagem} data-selecionado="true">
        <span className="escolha-hq-contorno" />
        <span className="escolha-hq-filete" />
        <span className="escolha-hq-retrato"><img src="/jogo/selecao-aprovada.webp" alt="" draggable={false} /></span>
      </span>
    </span>
  )
}
