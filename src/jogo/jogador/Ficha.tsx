/**
 * Ficha do personagem (HUD): selo com o retrato e o nível no canto, e a ficha completa ao tocar —
 * atributos (os 6 jeitos de resolver), inventário (8 espaços) e a proteção da Dona Cida.
 * Mesma linguagem da seleção de personagem: quadro de HQ, papel, marinho, cobalto e tarjas.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { HeartHandshake, X } from 'lucide-react'
import { NOMES_TIPOS } from '../teste/diagnostico'
import type { PersonagemId } from '../EscolhaPersonagem'
import type { Ficha as DadosFicha, Item } from './jogador'
import './jogador.css'

const RETRATO = (p: PersonagemId) => `/jogo/abertura/${p}/close.webp`
export const RETRATO_CIDA = '/jogo/personagens/dona-cida/retrato-neutra.webp'

type SeloProps = { personagem: PersonagemId; nome: string; ficha: DadosFicha; pulso: number; aoAbrir: () => void }

/** O selo do canto: retrato + nível. `pulso` muda a cada ganho (brilha e salta). */
export function SeloFicha({ personagem, nome, ficha, pulso, aoAbrir }: SeloProps) {
  return (
    <button type="button" className="jg-selo" data-pulso={pulso % 2} onClick={aoAbrir} aria-label={`Ficha de ${nome}: nível ${ficha.nivel}`}>
      <span className="jg-selo-retrato" key={pulso}><img src={RETRATO(personagem)} alt="" draggable={false} /></span>
      <span className="jg-selo-nivel">Nv {ficha.nivel}</span>
    </button>
  )
}

type FichaProps = { personagem: PersonagemId; nome: string; ficha: DadosFicha; sapos?: number; aberta: boolean; aoFechar: () => void }

export function FichaCompleta({ personagem, nome, ficha, sapos = 0, aberta, aoFechar }: FichaProps) {
  useEffect(() => {
    if (!aberta) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar() }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [aberta, aoFechar])
  if (!aberta) return null
  const vazios = Math.max(0, 8 - ficha.itens.length)
  return createPortal(
    <div className="jg-ficha-fundo" onClick={aoFechar}>
      <section className="jg-ficha" role="dialog" aria-modal="true" aria-label={`Ficha de ${nome}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="jg-ficha-fechar" onClick={aoFechar} aria-label="Fechar a ficha"><X size={22} aria-hidden="true" /></button>
        <header className="jg-ficha-topo">
          <figure className="jg-ficha-retrato"><img src={RETRATO(personagem)} alt="" /></figure>
          <div>
            <p className="jg-ficha-sobre">Ficha do personagem</p>
            <h2>{nome}</h2>
            <p className="jg-ficha-nivel">Nível {ficha.nivel} · {ficha.itens.length} de 8 salas</p>
          </div>
        </header>

        <h3>Atributos</h3>
        <ol className="jg-atributos">
          {ficha.ordem.map((t, k) => (
            <li key={t} data-forte={(k < 2 && ficha.atributos[t] > 0) || undefined} style={{ '--v': Math.max(0.04, ficha.atributos[t]), '--i': k } as CSSProperties}>
              <span>{NOMES_TIPOS[t].nome}</span>
              <i aria-hidden="true"><b /></i>
            </li>
          ))}
        </ol>

        <h3>Inventário</h3>
        <ul className="jg-inventario">
          {ficha.itens.map((it) => <li key={it.id}><CartaItem item={it} /></li>)}
          {Array.from({ length: vazios }, (_, k) => <li key={`v${k}`} className="jg-vazio" aria-label="Espaço vazio">?</li>)}
        </ul>

        <h3>Segredos</h3>
        <p className="jg-sapos"><span aria-hidden="true">🐸</span> Sapinhos de capelo achados: <b>{sapos} de 8</b>{sapos === 0 ? ' — tem um escondido em cada sala.' : ''}</p>

        <h3>Dona Cida</h3>
        <div className="jg-cida">
          <RetratoCida />
          <div className="jg-cida-barra" aria-label={`Dona Cida ${Math.round(ficha.protecao * 100)}% protegida`}>
            <span><HeartHandshake size={15} aria-hidden="true" /> Protegida</span>
            <i aria-hidden="true"><b style={{ width: `${Math.round(ficha.protecao * 100)}%` }} /></i>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  )
}

export function CartaItem({ item }: { item: Item }) {
  const [semIcone, setSemIcone] = useState(!item.icone)
  return (
    <span className="jg-item" data-foto={semIcone || undefined} title={item.nome}>
      {semIcone ? <img src={item.foto} alt="" /> : <img src={item.icone} alt="" onError={() => setSemIcone(true)} />}
      <small>{item.nome}</small>
    </span>
  )
}

export function RetratoCida({ expressao = 'neutra' }: { expressao?: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return <span className="jg-cida-retrato jg-cida-inicial" aria-hidden="true">C</span>
  return <img className="jg-cida-retrato" src={`/jogo/personagens/dona-cida/retrato-${expressao}.webp`} alt="" onError={() => setFalhou(true)} />
}
