/**
 * Interações jogáveis das salas (fatia do laboratório): segurar para desligar, close-up de uma pista e
 * a Dona Cida em quadrinho. Componentes "burros": a cena decide quando aparecem.
 */
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, PhoneCall } from 'lucide-react'
import { vibrar } from './juice'
import { GESTOS, MaoFantasma } from './MaoFantasma'
import { RetratoCida } from '../jogador/Ficha'
import './interacoes.css'

/** Anel que enche enquanto o dedo segura (1,1 s). Soltou antes: esvazia. */
export function Segurar({ x, y, rotulo, aoTique, aoConcluir }: { x: string; y: string; rotulo: string; aoTique: () => void; aoConcluir: () => void }) {
  const [carga, setCarga] = useState(0)
  const botao = useRef<HTMLButtonElement>(null)
  const segurando = useRef(false)
  const feito = useRef(false)
  // as funções chegam novas a cada render do pai (o balão digitando re-renderiza tudo): por referência,
  // para o relógio do anel não reiniciar e perder tempo
  const tique = useRef(aoTique)
  tique.current = aoTique
  const concluir = useRef(aoConcluir)
  concluir.current = aoConcluir
  useEffect(() => {
    let raf = 0
    let ultimo = performance.now()
    let tiques = 0
    const passo = (agora: number) => {
      const dt = agora - ultimo
      ultimo = agora
      setCarga((c) => {
        if (feito.current) return 1
        const n = Math.max(0, Math.min(1, c + (segurando.current ? dt / 1100 : -dt / 500)))
        if (segurando.current && Math.floor(n * 6) > tiques) { tiques = Math.floor(n * 6); tique.current() }
        if (!segurando.current) tiques = Math.floor(n * 6)
        if (n >= 1 && !feito.current) { feito.current = true; queueMicrotask(() => concluir.current()) }
        return n
      })
      raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [])
  const r = 34
  const volta = 2 * Math.PI * r
  return (
    <button
      ref={botao}
      type="button"
      className="it-segurar"
      style={{ left: x, top: y }}
      aria-label={rotulo}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); segurando.current = true; vibrar('toque') }}
      onPointerUp={() => { segurando.current = false }}
      onPointerCancel={() => { segurando.current = false }}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); segurando.current = true } }}
      onKeyUp={() => { segurando.current = false }}
      onContextMenu={(e) => e.preventDefault()}
      data-carga={carga > 0 || undefined}
    >
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r={r} className="it-segurar-fundo" />
        <circle cx="40" cy="40" r={r} className="it-segurar-carga" strokeDasharray={volta} strokeDashoffset={volta * (1 - carga)} />
      </svg>
      <span className="it-segurar-rotulo" aria-hidden="true">Segure</span>
      {carga === 0 && <MaoFantasma raiz={botao} atraso={1400} trajeto={(r) => GESTOS.segurar(r)} />}
    </button>
  )
}

/** Close-up de uma pista, como um quadro de HQ por cima da cena. */
export function Inspecao({ imagem, titulo, texto, aoVoltar }: { imagem: string; titulo: string; texto: string; aoVoltar: () => void }) {
  const [semImagem, setSemImagem] = useState(false)
  return (
    <div className="it-inspecao" onClick={aoVoltar}>
      <figure className="it-inspecao-quadro" onClick={(e) => e.stopPropagation()}>
        {!semImagem && <img src={imagem} alt="" onError={() => setSemImagem(true)} />}
        <figcaption>
          <strong>{titulo}</strong>
          <span>{texto}</span>
        </figcaption>
      </figure>
      <button type="button" className="it-voltar" onClick={aoVoltar}><ArrowLeft size={18} aria-hidden="true" /> Voltar pra sala</button>
    </div>
  )
}

/** A Dona Cida em cena: retrato, balão de HQ e (se for ligação) a tarja de chamada. Toque avança. */
export function PainelCida({ expressao, ligacao, imagem, fala, aoTocar }: { expressao: string; ligacao: boolean; imagem?: string; fala: { texto: string; n: number }; aoTocar: () => void }) {
  const [semImagem, setSemImagem] = useState(false)
  return (
    <div className="it-cida" data-quadro={(imagem && !semImagem) || undefined} onClick={aoTocar} role="group" aria-label="Dona Cida">
      {imagem && !semImagem && (
        <figure className="it-cida-grande"><img src={imagem} alt="A Dona Cida na janela da casa vizinha, acenando." onError={() => setSemImagem(true)} /></figure>
      )}
      <div className="it-cida-quadro">
        {ligacao && <span className="it-cida-chamada"><PhoneCall size={14} aria-hidden="true" /> Chamada · Dona Cida</span>}
        <RetratoCida expressao={expressao} />
        <span className="it-cida-nome">Dona Cida</span>
      </div>
      <p className="it-cida-balao" key={fala.texto}>
        <span>{fala.texto.slice(0, fala.n)}</span>
        <span className="hq-invisivel" aria-hidden="true">{fala.texto.slice(fala.n)}</span>
      </p>
      <p className="sr-only" aria-live="polite">{fala.n >= fala.texto.length ? `Dona Cida: ${fala.texto}` : ''}</p>
    </div>
  )
}

/** Quadro de HQ em tela cheia (o final na casa da Dona Cida), com legenda de narração e sobreposições. */
export function QuadroFinal({ imagem, legenda, pingente, personagem, aoApertar }: { imagem: string; legenda?: string; pingente?: string; personagem?: string; aoApertar?: () => void }) {
  const [apertou, setApertou] = useState(false)
  return (
    <div className="it-final" key={imagem} data-quadrado={!!pingente || undefined}>
      {/* com o pingente, o close vira um quadro quadrado de HQ e o pingente escolhido cobre o desenhado */}
      <div className="it-final-moldura">
      <img className="it-final-arte" src={imagem} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
      {pingente && (
        <button
          type="button"
          className="it-final-pingente"
          data-apertou={apertou || undefined}
          aria-label="Apertar o botão da Dona Cida"
          disabled={apertou || !aoApertar}
          onClick={() => { setApertou(true); vibrar('alarme'); aoApertar?.() }}
        >
          <img src={pingente} alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </button>
      )}
      </div>
      {legenda && <p className="it-final-legenda" key={legenda}>{legenda}</p>}
      {personagem && <img className="it-final-personagem" src={personagem} alt="" />}
    </div>
  )
}
