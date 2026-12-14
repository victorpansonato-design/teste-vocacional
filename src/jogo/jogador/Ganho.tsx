/**
 * O que a escolha rendeu, logo depois de feita: os atributos que subiram ("+ Investigação"), o item
 * que entrou no inventário e o nível novo. Tudo voa para o selo da ficha no canto.
 */
import type { CSSProperties } from 'react'
import type { Item } from './jogador'
import { CartaItem } from './Ficha'

export type DadosGanho = { atributos: { nome: string; forte: boolean }[]; item: Item | null; nivel: number }

export function Ganho({ ganho, personagem, aoPular }: { ganho: DadosGanho; personagem: string; aoPular: () => void }) {
  return (
    <div className="jg-ganho" onClick={aoPular} role="status" aria-live="polite">
      {/* o personagem comemora junto (de frente, pulando no canto) */}
      <img className="jg-ganho-personagem" src={`/jogo/personagens/${personagem}/frente.webp`} alt="" aria-hidden="true" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="jg-ganho-faiscas" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}</div>
      <ul className="jg-ganho-atributos">
        {ganho.atributos.map((a, k) => (
          <li key={a.nome} data-forte={a.forte || undefined} style={{ '--i': k } as CSSProperties}>+ {a.nome}</li>
        ))}
      </ul>
      {ganho.item && (
        <div className="jg-ganho-item">
          <span className="jg-ganho-rotulo">Item novo</span>
          <CartaItem item={ganho.item} />
        </div>
      )}
      <span className="jg-ganho-nivel">Nível {ganho.nivel}!</span>
      <span className="sr-only">Ganhou {ganho.atributos.map((a) => a.nome).join(' e ')}{ganho.item ? ` e o item ${ganho.item.nome}` : ''}. Nível {ganho.nivel}.</span>
    </div>
  )
}
