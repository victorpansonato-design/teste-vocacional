import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, MountainSnow, Pointer, Volume2, VolumeX } from 'lucide-react'
import { audioSuportado } from '@/voz/audio'
import voo from '../../prototipos/neve/texturas/voo.webp'
import './escolha-personagem.css'

const personagens = [
  { id: 'caio', nome: 'Caio' },
  { id: 'lia', nome: 'Lia' },
  { id: 'victor', nome: 'Victor' },
] as const

const arte = '/jogo/selecao-aprovada.webp'
export type PersonagemId = (typeof personagens)[number]['id']

export function carregarArteDaEscolha() {
  const imagem = new Image()
  imagem.src = arte
  void imagem.decode().catch(() => {})
}

interface Props {
  neve?: boolean
  selecionado: PersonagemId | null
  confirmado: boolean
  mudo: boolean
  transitando: boolean
  aoSelecionar: (personagem: PersonagemId) => void
  aoConfirmar: () => void
  aoVoltar: () => void
  aoAlternarSom: () => void
}

export function EscolhaPersonagem({ neve, selecionado, confirmado, mudo, transitando, aoSelecionar, aoConfirmar, aoVoltar, aoAlternarSom }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null)
  const elenco = neve ? personagens.filter(({ id }) => id === 'lia') : personagens
  useEffect(() => { if (!transitando) titulo.current?.focus({ preventScroll: true }) }, [transitando])

  return (
    <section className={neve ? 'escolha-hq elenco-neve' : 'escolha-hq'} aria-labelledby="escolha-hq-titulo">
      <div className="escolha-hq-pagina">
        <nav className="escolha-hq-acoes" aria-label="Controles da seleção">
          <button type="button" aria-label="Voltar aos jogos" onClick={aoVoltar}>
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          {audioSuportado && (
            <button type="button" aria-label={mudo ? 'Ativar som' : 'Silenciar som'} onClick={aoAlternarSom}>
              {mudo ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
            </button>
          )}
        </nav>

        <header>
          <h1 id="escolha-hq-titulo" ref={titulo} tabIndex={-1} aria-describedby={neve ? 'neve-resumo' : undefined}>
            {neve ? 'Rota Radical' : <>Escolha seu<br />personagem</>}
          </h1>
          {neve && <p id="neve-resumo">Descubra seus interesses em poucos minutos.</p>}
        </header>

        <div className="escolha-hq-area">
          <div className="escolha-hq-quadros" role="group" aria-label="Personagens" data-com-escolha={selecionado !== null}>
            {elenco.map(({ id, nome }) => (
              <div key={id} className="escolha-hq-quadro" data-avatar={id} data-selecionado={id === selecionado}>
                <div className="escolha-hq-camada" aria-hidden="true">
                  <span className="escolha-hq-contorno" />
                  <span className="escolha-hq-filete" />
                  <span className="escolha-hq-retrato">
                    <span className="escolha-hq-nome">{nome}</span>
                    {neve ? (
                      <>
                        <img src={voo} alt="" draggable={false} />
                        <span className="neve-pistas" id="neve-pistas">
                          <MountainSnow aria-hidden="true" /> 3 pistas · 8 escolhas
                        </span>
                      </>
                    ) : (
                      <img src={arte} alt="" width={941} height={1672} draggable={false} />
                    )}
                    <span className="escolha-hq-sombra" />
                  </span>
                  {id === selecionado && (
                    <>
                      <span className="escolha-hq-reflexo" />
                      {neve && <Check className="jogo-check" />}
                    </>
                  )}
                </div>
                <button type="button" aria-label={nome} aria-pressed={id === selecionado}
                  aria-describedby={neve ? 'neve-pistas' : undefined} onClick={() => aoSelecionar(id)} />
              </div>
            ))}
          </div>
        </div>

        <div className="escolha-hq-rodape">
          {neve && !selecionado && (
            <p className="neve-instrucao"><Pointer size={20} aria-hidden="true" /> Selecione a Lia para começar</p>
          )}
          {selecionado && (
            <button type="button" className="escolha-hq-comecar" aria-disabled={confirmado} onClick={aoConfirmar}>
              {confirmado ? 'Escolha confirmada' : 'Começar o jogo'}
              {confirmado ? <Check size={22} aria-hidden="true" /> : <ArrowRight size={22} aria-hidden="true" />}
            </button>
          )}
          <span className="sr-only" role="status">{confirmado && 'Personagem confirmado.'}</span>
        </div>
      </div>
    </section>
  )
}
