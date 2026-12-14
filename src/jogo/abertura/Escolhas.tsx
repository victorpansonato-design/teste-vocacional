/**
 * Cartões de escolha com fotos reais, em quadros de HQ (mesma identidade da seleção de personagem).
 * Serve para 2 ou 3 opções lado a lado e para a grade final (8 opções, até 2 escolhas + "Pronto").
 */
import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'

export type OpcaoCartao = { id: string; rotulo: string; foto: string; alt: string }

type Props = {
  titulo: string
  opcoes: OpcaoCartao[]
  maximo: number
  escolhidas: string[]
  /** Escolha feita (cartões travados, o escolhido em destaque). */
  concluida: boolean
  aoTocar: (id: string) => void
  aoConfirmar?: () => void
  /** Aviso curto (ex.: já escolheu o máximo). */
  aviso?: string
}

export function Escolhas({ titulo, opcoes, maximo, escolhidas, concluida, aoTocar, aoConfirmar, aviso }: Props) {
  const grade = opcoes.length > 3
  return (
    <section
      className="hq-escolhas"
      data-grade={grade}
      data-colunas={grade ? 3 : opcoes.length}
      aria-label={titulo}
      data-escolhida={concluida || undefined}
    >
      {grade && <h2 className="hq-escolhas-titulo">{titulo}</h2>}
      <div className="hq-escolhas-cartoes">
        {opcoes.map((e, i) => {
          const marcada = escolhidas.includes(e.id)
          return (
            <button
              key={e.id}
              type="button"
              className="hq-escolha"
              data-id={e.id}
              data-estado={concluida ? (marcada ? 'sim' : 'nao') : marcada ? 'marcada' : undefined}
              style={{ '--i': i } as CSSProperties}
              aria-pressed={maximo > 1 ? marcada : undefined}
              disabled={concluida}
              onClick={() => aoTocar(e.id)}
            >
              <span className="hq-escolha-foto"><img src={e.foto} alt={e.alt} draggable={false} /></span>
              <span className="hq-escolha-rotulo">{e.rotulo}</span>
            </button>
          )
        })}
      </div>
      {maximo > 1 && (
        <div className="hq-escolhas-rodape">
          <span className="hq-escolhas-conta" aria-live="polite">{aviso ? <b className="hq-escolhas-aviso" key={aviso}>{aviso}</b> : `${escolhidas.length} de ${maximo}`}</span>
          <button type="button" className="hq-escolhas-pronto" disabled={!escolhidas.length || concluida} onClick={aoConfirmar}>
            Pronto <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  )
}
