import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, Check, CircuitBoard, UsersRound, Volume2, VolumeX } from 'lucide-react'
import type { GuiaId } from '@/conversa/roteiro'
import { creditos, opcoesAtividade, opcoesPortal, resultado, type Atividade, type Portal } from './conteudo'
import { criarSomRota } from './som'
import './rota.css'

const personagens = [
  { nome: 'Caio', detalhe: 'Óculos e fones azuis', cor: '#98bbff' },
  { nome: 'Lia', detalhe: 'Tranças e mochila azul', cor: '#ffe391' },
  { nome: 'Rafa', detalhe: 'Fones no pescoço', cor: '#cdbfff' },
]
type Personagem = (typeof personagens)[number]

type Fase =
  | { tipo: 'guia' }
  | { tipo: 'elenco'; personagem?: Personagem }
  | { tipo: 'percurso' | 'atividade'; personagem: Personagem }
  | { tipo: 'reacao' | 'portal'; personagem: Personagem; atividade: Atividade }
  | { tipo: 'travessia' | 'resultado'; personagem: Personagem; atividade: Atividade; portal: Portal }

const audioGuia: Record<GuiaId, string> = {
  nina: '/audio/nina/transicao.convite.1.9c244a9e.mp3',
  theo: '/audio/theo/transicao.convite.1.816f7a4e.mp3',
}

export default function Rota({ guia, aoSair }: { guia: GuiaId; aoSair: () => void }) {
  const [fase, setFase] = useState<Fase>({ tipo: 'guia' })
  const [mudo, setMudo] = useState(false)
  const [falando, setFalando] = useState(false)
  const [som] = useState(criarSomRota)
  const narracao = useRef<HTMLAudioElement>(null)
  const tela = useRef<HTMLDivElement>(null)
  const nomeGuia = guia === 'nina' ? 'Nina' : 'Theo'
  const personagem = 'personagem' in fase ? fase.personagem : undefined
  const escolhido = 'portal' in fase ? opcoesPortal[fase.portal] : undefined
  const afinidade = fase.tipo === 'resultado' ? resultado(fase.atividade, fase.portal) : undefined

  useEffect(() => () => som.encerrar(), [som])

  useEffect(() => {
    const pausarAoOcultar = () => {
      if (document.hidden) {
        narracao.current?.pause()
        som.mutar(true)
      } else {
        som.mutar(mudo)
      }
    }
    document.addEventListener('visibilitychange', pausarAoOcultar)
    pausarAoOcultar()
    return () => document.removeEventListener('visibilitychange', pausarAoOcultar)
  }, [mudo, som])

  useEffect(() => {
    tela.current?.scrollTo(0, 0)
    tela.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [fase.tipo])

  useEffect(() => {
    const curto = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (fase.tipo === 'percurso') {
      const t = window.setTimeout(() => setFase({ ...fase, tipo: 'atividade' }), curto ? 140 : 2500)
      return () => clearTimeout(t)
    }
    if (fase.tipo === 'travessia') {
      const t = window.setTimeout(() => {
        som.tocar('resultado')
        setFase({ ...fase, tipo: 'resultado' })
      }, curto ? 140 : 2100)
      return () => clearTimeout(t)
    }
  }, [fase, som])

  function narrar() {
    const audio = narracao.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    setMudo(false)
    setFalando(true)
    audio.currentTime = 0
    void audio.play().catch(() => setFalando(false))
  }

  function comecar(avatar: Personagem) {
    som.mutar(mudo)
    if (!mudo) som.iniciar()
    setFase({ tipo: 'percurso', personagem: avatar })
  }

  function terminarTravessia() {
    if (fase.tipo !== 'travessia') return
    som.tocar('resultado')
    setFase({ ...fase, tipo: 'resultado' })
  }

  function sair() {
    narracao.current?.pause()
    som.encerrar()
    aoSair()
  }

  return (
    <main className="rota" data-fase={fase.tipo}>
      <header className="rota-cabecalho">
        <button type="button" className="rota-icone" aria-label="Sair do teste vocacional" onClick={sair}>
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <span>TESTE <strong>VOCACIONAL</strong></span>
        <button
          type="button"
          className="rota-icone"
          aria-label={mudo ? 'Ativar som' : 'Silenciar som'}
          onClick={() => {
            if (mudo && fase.tipo !== 'guia' && fase.tipo !== 'elenco') som.iniciar()
            if (!mudo) narracao.current?.pause()
            som.mutar(!mudo)
            setMudo(!mudo)
          }}
        >
          {mudo ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
        </button>
      </header>

      <div className="rota-conteudo" ref={tela}>
        {fase.tipo === 'guia' && (
          <section className="rota-secao rota-intro">
            <div className="rota-texto">
              <span className="rota-sobretitulo">Teste vocacional</span>
              <h1 tabIndex={-1}>O que move<br />você?</h1>
            </div>
            <div className="rota-conversa">
              <div className="rota-orbe" data-guia={guia} data-falando={falando} aria-hidden="true">
                <i /><i />
              </div>
              <div className="rota-balao">
                <div className="rota-balao-topo">
                  <strong>{nomeGuia}</strong>
                  <button type="button" className="rota-icone rota-ouvir" aria-label={falando ? 'Pausar fala' : 'Ouvir ' + nomeGuia} onClick={narrar}>
                    <AudioLines size={17} aria-hidden="true" />
                  </button>
                  <audio ref={narracao} src={audioGuia[guia]} preload="none" onPause={() => setFalando(false)} onEnded={() => setFalando(false)} />
                </div>
                <p>Ao longo da rota, vão aparecer situações e caminhos. Toque no que você teria vontade de experimentar.</p>
              </div>
            </div>
            <button type="button" className="rota-acao" onClick={() => {
              narracao.current?.pause()
              setFase({ tipo: 'elenco' })
            }}>
              Escolher personagem <ArrowRight size={20} aria-hidden="true" />
            </button>
          </section>
        )}

        {fase.tipo === 'elenco' && (
          <section className="rota-secao rota-elenco">
            <div className="rota-texto">
              <h1 tabIndex={-1}>Escolha seu<br />personagem.</h1>
            </div>
            <div className="rota-personagens" role="group" aria-label="Personagens" data-selecionado={!!personagem}>
              {personagens.map((avatar) => (
                <button
                  type="button"
                  className="rota-personagem"
                  key={avatar.nome}
                  aria-pressed={avatar === personagem}
                  style={{ '--avatar': avatar.cor } as React.CSSProperties}
                  onClick={() => setFase({ tipo: 'elenco', personagem: avatar })}
                >
                  <span className="rota-personagem-letra" aria-hidden="true">{avatar.nome[0]}</span>
                  <span><strong>{avatar.nome}</strong><small>{avatar.detalhe}</small></span>
                  {avatar === personagem && <Check size={19} aria-hidden="true" />}
                </button>
              ))}
            </div>
            <button type="button" className="rota-acao" disabled={!personagem} onClick={() => personagem && comecar(personagem)}>
              Começar o jogo <ArrowRight size={20} aria-hidden="true" />
            </button>
          </section>
        )}

        {fase.tipo === 'percurso' && (
          <section className="rota-secao rota-corte">
            <div className="rota-trajeto" aria-hidden="true">
              <span style={{ '--avatar': fase.personagem.cor } as React.CSSProperties}>{fase.personagem.nome[0]}</span>
            </div>
            <div className="rota-texto">
              <span className="rota-sobretitulo">{fase.personagem.nome}</span>
              <h1 tabIndex={-1}>A oficina está aberta.</h1>
            </div>
            <button type="button" className="rota-link" onClick={() => setFase({ ...fase, tipo: 'atividade' })}>Pular abertura <ArrowRight size={16} aria-hidden="true" /></button>
          </section>
        )}

        {fase.tipo === 'atividade' && (
          <section className="rota-secao">
            <div className="rota-texto">
              <span className="rota-sobretitulo">Na oficina · 1 de 2</span>
              <h1 tabIndex={-1}>Por onde você quer começar?</h1>
            </div>
            <div className="rota-opcoes">
              {(Object.keys(opcoesAtividade) as Atividade[]).map((id) => {
                const opcao = opcoesAtividade[id]
                const Icone = id === 'prototipo' ? CircuitBoard : UsersRound
                return (
                  <button type="button" key={id} className="rota-opcao" onClick={() => {
                    som.tocar('reacao')
                    setFase({ tipo: 'reacao', personagem: fase.personagem, atividade: id })
                  }}>
                    <Icone size={24} className="rota-opcao-icone" aria-hidden="true" />
                    <span><strong>{opcao.titulo}</strong><small>{opcao.descricao}</small></span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {fase.tipo === 'reacao' && (
          <section className="rota-secao rota-reacao" data-atividade={fase.atividade}>
            <div className="rota-resposta-visual" aria-hidden="true">
              {fase.atividade === 'prototipo' ? <CircuitBoard size={64} /> : <UsersRound size={64} />}
            </div>
            <div className="rota-texto">
              <h1 tabIndex={-1}>{opcoesAtividade[fase.atividade].titulo}</h1>
              <p>{opcoesAtividade[fase.atividade].reacao}</p>
            </div>
            <button type="button" className="rota-acao" onClick={() => setFase({ ...fase, tipo: 'portal' })}>
              Ver os portais <ArrowRight size={20} aria-hidden="true" />
            </button>
          </section>
        )}

        {fase.tipo === 'portal' && (
          <section className="rota-secao">
            <div className="rota-texto">
              <span className="rota-sobretitulo">Portais · 2 de 2</span>
              <h1 tabIndex={-1}>Qual rotina você toparia experimentar?</h1>
            </div>
            <div className="rota-portais">
              {(Object.keys(opcoesPortal) as Portal[]).map((id) => {
                const opcao = opcoesPortal[id]
                return (
                  <button type="button" key={id} className="rota-portal" onClick={() => {
                    som.tocar('portal')
                    setFase({ ...fase, tipo: 'travessia', portal: id })
                  }}>
                    {opcao.imagem && <img src={opcao.imagem} alt={opcao.alt} />}
                    <strong>{opcao.titulo}</strong>
                    <small>{opcao.descricao}</small>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
            <details className="rota-creditos">
              <summary>Fontes das fotos</summary>
              {Object.entries(creditos).map(([id, foto]) => (
                <p key={id}>
                  <a href={foto.fonte} target="_blank" rel="noopener noreferrer">{foto.descricao} {'·'} {foto.autor}</a>
                  {' · '}<a href={foto.licencaUrl} target="_blank" rel="noopener noreferrer">{foto.licenca}</a> {'·'} Wikimedia Commons. Fotos redimensionadas para o jogo.
                </p>
              ))}
            </details>
          </section>
        )}

        {fase.tipo === 'travessia' && escolhido && (
          <section className="rota-secao rota-corte rota-travessia" data-portal={fase.portal}>
            {escolhido.imagem && <img className="rota-travessia-foto" src={escolhido.imagem} alt={escolhido.alt} />}
            <div className="rota-texto">
              <h1 tabIndex={-1}>{escolhido.titulo}</h1>
              <p>{escolhido.reacao}</p>
            </div>
            <button type="button" className="rota-link" onClick={terminarTravessia}>Ver resultado <ArrowRight size={16} aria-hidden="true" /></button>
          </section>
        )}

        {fase.tipo === 'resultado' && afinidade && (
          <section className="rota-secao rota-resultado" data-portal={fase.portal}>
            <div className="rota-cartao">
              <span className="rota-sobretitulo">Sua rota · {fase.personagem.nome}</span>
              <h1 tabIndex={-1}>{afinidade.area}</h1>
              <p>{afinidade.texto}</p>
            </div>
            <div className="rota-cursos">
              <h2>Cursos para explorar</h2>
              {afinidade.cursos.map((curso) => (
                <a key={curso.url} href={curso.url} target="_blank" rel="noopener noreferrer">
                  <span><strong>{curso.nome}</strong><small>{curso.motivo}</small></span>
                  <ArrowUpRight size={19} aria-hidden="true" />
                </a>
              ))}
            </div>
            <div className="rota-final">
              <button type="button" className="rota-link" onClick={() => {
                som.encerrar()
                setFase({ tipo: 'elenco' })
              }}>Jogar de novo <ArrowRight size={16} aria-hidden="true" /></button>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
