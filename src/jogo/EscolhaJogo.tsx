import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, Volume2, VolumeX } from 'lucide-react'
import { audioSuportado } from '@/voz/audio'
import vale from '../../prototipos/neve/texturas/vale.webp'
import lia from '../../prototipos/neve/texturas/lia.webp'
import './escolha-personagem.css'
import './escolha-jogo.css'

const opcoes = [
  { id: 'altitude', nome: 'Rota Radical', apoio: 'Snowboard com a Lia', arte: vale },
  { id: 'predio', nome: 'O Prédio', apoio: 'Ajude a Dona Cida', arte: '/jogo/abertura/lia/chegada.webp' },
] as const
export type Jogo = typeof opcoes[number]['id']
type Props = {
  escolhido: Jogo | null
  mudo: boolean
  transitando: boolean
  selecionar: (id: Jogo) => void
  avancar: () => void
  voltar: () => void
  som: () => void
}
export function EscolhaJogo({ escolhido, mudo, transitando, selecionar, avancar, voltar, som }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (!transitando) titulo.current?.focus({ preventScroll: true }) }, [transitando])
  return (
    <section className="escolha-hq jogos" aria-labelledby="jogos-titulo">
      <div className="escolha-hq-pagina">
        <nav className="escolha-hq-acoes" aria-label="Controles da seleção">
          <button type="button" aria-label="Voltar à introdução" onClick={voltar}>
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          {audioSuportado && (
            <button type="button" aria-label={mudo ? 'Ativar som' : 'Silenciar som'} onClick={som}>
              {mudo ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
            </button>
          )}
        </nav>
        <header>
          <h1 id="jogos-titulo" tabIndex={-1} ref={titulo}>Escolha seu<br />jogo</h1>
          {escolhido === 'altitude' && (
            <p id="neve-resumo" role="status">Leve a luz ao porto com a Lia. Em 3 pistas, 8 escolhas revelam seus interesses.</p>
          )}
        </header>
        <div className="escolha-hq-area">
          <div className="escolha-hq-quadros" role="group" aria-label="Jogos" data-com-escolha={!!escolhido}>
            {opcoes.map(({ id, nome, apoio, arte }) => (
              <div key={id} className="escolha-hq-quadro" data-jogo={id} data-selecionado={escolhido === id}>
                <div className="escolha-hq-camada" aria-hidden="true">
                  <span className="escolha-hq-contorno" />
                  <span className="escolha-hq-filete" />
                  <span className="escolha-hq-retrato">
                    <img src={arte} alt="" draggable={false} />
                    {id === 'altitude' && <img className="radical-lia" src={lia} alt="" draggable={false} />}
                    <span className="jogo-nome">
                      <b>{nome}</b>
                      <span id={`apoio-${id}`}>{apoio}</span>
                    </span>
                    <span className="escolha-hq-sombra" />
                  </span>
                  {escolhido === id && (
                    <>
                      <span className="escolha-hq-reflexo" />
                      <Check className="jogo-check" />
                    </>
                  )}
                </div>
                <button type="button" aria-pressed={escolhido === id} aria-label={nome}
                  aria-describedby={`apoio-${id}`} onClick={() => selecionar(id)} />
              </div>
            ))}
          </div>
        </div>
        <footer className="escolha-hq-rodape">
          {escolhido && (
            <button type="button" className="escolha-hq-comecar" onClick={avancar}
              aria-describedby={escolhido === 'altitude' ? 'neve-resumo' : undefined}>
              {escolhido === 'altitude' ? 'Descer com a Lia' : 'Escolher personagem'} <ArrowRight size={22} aria-hidden="true" />
            </button>
          )}
        </footer>
      </div>
    </section>
  )
}
