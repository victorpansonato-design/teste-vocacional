import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Volume2, VolumeX } from 'lucide-react'
import { audioSuportado } from '@/voz/audio'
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
  selecionado: PersonagemId | null
  confirmado: boolean
  mudo: boolean
  transitando: boolean
  aoSelecionar: (personagem: PersonagemId) => void
  aoConfirmar: () => void
  aoVoltar: () => void
  aoAlternarSom: () => void
  /** Textos do teste rápido, que não é um jogo. */
  rotulo?: string
  rotuloVoltar?: string
  titulo?: ReactNode
  /** Os quadros só entram depois que o título terminou de aparecer. */
  esperando?: boolean
}

export function EscolhaPersonagem({ selecionado, confirmado, mudo, transitando, aoSelecionar, aoConfirmar, aoVoltar, aoAlternarSom, rotulo = 'Começar o jogo', rotuloVoltar = 'Voltar aos jogos', titulo: frase, esperando }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (!transitando) titulo.current?.focus({ preventScroll: true }) }, [transitando])

  return (
    <section className="escolha-hq" data-esperando={esperando || undefined} aria-labelledby="escolha-hq-titulo">
      <div className="escolha-hq-pagina">
        <nav className="escolha-hq-acoes" aria-label="Controles da seleção">
          <button type="button" aria-label={rotuloVoltar} onClick={aoVoltar}>
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          {audioSuportado && (
            <button type="button" aria-label={mudo ? 'Ativar som' : 'Silenciar som'} onClick={aoAlternarSom}>
              {mudo ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
            </button>
          )}
        </nav>

        <header>
          <h1 id="escolha-hq-titulo" ref={titulo} tabIndex={-1}>
            {frase ?? <>Escolha seu<br />personagem</>}
          </h1>
        </header>

        <div className="escolha-hq-area">
          <div className="escolha-hq-quadros" role="group" aria-label="Personagens" data-com-escolha={selecionado !== null}>
            {personagens.map(({ id, nome }) => (
              <div key={id} className="escolha-hq-quadro" data-avatar={id} data-selecionado={id === selecionado}>
                <div className="escolha-hq-camada" aria-hidden="true">
                  <span className="escolha-hq-contorno" />
                  <span className="escolha-hq-filete" />
                  <span className="escolha-hq-retrato">
                    <span className="escolha-hq-nome">{nome}</span>
                    <img src={arte} alt="" width={941} height={1672} draggable={false} />
                    <span className="escolha-hq-sombra" />
                  </span>
                  {id === selecionado && <span className="escolha-hq-reflexo" />}
                </div>
                <button type="button" aria-label={nome} aria-pressed={id === selecionado} onClick={() => aoSelecionar(id)} />
              </div>
            ))}
          </div>
        </div>

        <div className="escolha-hq-rodape">
          {selecionado && (
            <button type="button" className="escolha-hq-comecar" aria-disabled={confirmado} onClick={aoConfirmar}>
              {confirmado ? 'Escolha confirmada' : rotulo}
              {confirmado ? <Check size={22} aria-hidden="true" /> : <ArrowRight size={22} aria-hidden="true" />}
            </button>
          )}
          <span className="sr-only" role="status">{confirmado && 'Personagem confirmado.'}</span>
        </div>
      </div>
    </section>
  )
}
