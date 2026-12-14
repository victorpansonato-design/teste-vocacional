/**
 * Um verbo por sala. Em cada mecânica, o GESTO é a própria escolha (mesmas opções e pesos do teste,
 * com as fotos reais): arrastar a peça até o colar, projetar um slide, carimbar o plano, circular no
 * quadro. Todas aceitam um toque simples como alternativa (acessibilidade e quem não entender o gesto).
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react'
import { ChevronLeft, ChevronRight, Hand, Presentation, Stamp } from 'lucide-react'
import type { OpcaoCartao } from '../abertura/Escolhas'
import { vibrar } from '../abertura/juice'
import { RetratoCida } from '../jogador/Ficha'
import { GESTOS, MaoFantasma } from '../abertura/MaoFantasma'
import './mecanicas.css'

import type { TipoMecanica } from './salas'
export type { TipoMecanica }
type Props = { tipo: TipoMecanica; titulo: string; opcoes: OpcaoCartao[]; aoEscolher: (id: string) => void; aoSom: (e: 'toque' | 'escolha' | 'pista' | 'item' | 'carga') => void }

export function Mecanica(p: Props) {
  if (p.tipo === 'colar') return <Colar {...p} />
  if (p.tipo === 'projetor') return <Projetor {...p} />
  if (p.tipo === 'carimbo') return <Carimbo {...p} />
  return <Quadro {...p} />
}

function Foto({ o }: { o: OpcaoCartao }) {
  return (
    <>
      <span className="mc-foto"><img src={o.foto} alt={o.alt} draggable={false} /></span>
      <span className="mc-rotulo">{o.rotulo}</span>
    </>
  )
}

// ───────────── ateliê: arrastar a peça até o colar da Dona Cida ─────────────
/** O cartão do meio (ou o único): é nele que a mãozinha demonstra o gesto. */
const doMeio = (r: HTMLElement, sel: string) => { const l = r.querySelectorAll(sel); return l[Math.floor((l.length - 1) / 2)] ?? null }

function Colar({ titulo, opcoes, aoEscolher, aoSom }: Props) {
  const raiz = useRef<HTMLElement>(null)
  const alvo = useRef<HTMLDivElement>(null)
  const [arrasto, setArrasto] = useState<{ id: string; dx: number; dy: number; x0: number; y0: number } | null>(null)
  const [perto, setPerto] = useState(false)
  const [encaixou, setEncaixou] = useState<string | null>(null)
  const dentro = (x: number, y: number) => {
    const r = alvo.current?.getBoundingClientRect()
    return !!r && x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30
  }
  const encaixar = (id: string) => {
    if (encaixou) return
    setEncaixou(id)
    aoSom('item')
    vibrar('item')
    setTimeout(() => aoEscolher(id), 900)
  }
  return (
    <section ref={raiz} className="mc mc-colar" aria-label={titulo}>
      <MaoFantasma raiz={raiz} atraso={1200} levar={(r) => doMeio(r, '.mc-cartao')} trajeto={(r) => GESTOS.arrastar(doMeio(r, '.mc-cartao'), r.querySelector('.mc-cida-alvo'))} />
      <div className="mc-cida" ref={alvo} data-perto={perto || undefined} data-encaixou={!!encaixou || undefined}>
        <RetratoCida expressao={encaixou ? 'aliviada' : 'neutra'} />
        <span className="mc-cida-alvo" aria-hidden="true" />
        <span className="mc-dica-gesto"><Hand size={15} aria-hidden="true" /> Arraste a peça até o colar</span>
      </div>
      <div className="mc-cartoes" data-n={opcoes.length}>
        {opcoes.map((o, k) => {
          const meu = arrasto?.id === o.id
          return (
            <button
              key={o.id}
              type="button"
              className="mc-cartao"
              data-id={o.id}
              data-arrastando={meu || undefined}
              data-sumiu={(encaixou && encaixou !== o.id) || undefined}
              data-encaixou={encaixou === o.id || undefined}
              style={{ '--i': k, ...(meu ? { translate: `${arrasto.dx}px ${arrasto.dy}px` } : {}) } as CSSProperties}
              onPointerDown={(e: PE<HTMLButtonElement>) => {
                if (encaixou) return
                e.currentTarget.setPointerCapture(e.pointerId)
                setArrasto({ id: o.id, dx: 0, dy: 0, x0: e.clientX, y0: e.clientY })
                aoSom('toque')
              }}
              onPointerMove={(e) => {
                if (!meu) return
                setArrasto({ ...arrasto, dx: e.clientX - arrasto.x0, dy: e.clientY - arrasto.y0 })
                const p = dentro(e.clientX, e.clientY)
                if (p !== perto) { setPerto(p); if (p) vibrar('toque') }
              }}
              onPointerUp={(e) => {
                if (!meu) return
                const moveu = Math.hypot(arrasto.dx, arrasto.dy) > 12
                setArrasto(null)
                setPerto(false)
                // soltou no colar — ou só tocou (o toque também vale: a peça voa sozinha)
                if (!moveu || dentro(e.clientX, e.clientY)) encaixar(o.id)
              }}
              onPointerCancel={() => { setArrasto(null); setPerto(false) }}
              onClick={(e) => { if (e.detail === 0) encaixar(o.id) /* teclado */ }}
            >
              <Foto o={o} />
            </button>
          )
        })}
      </div>
    </section>
  )
}

// ───────────── auditório: deslizar os slides no projetor e apresentar um ─────────────
function Projetor({ titulo, opcoes, aoEscolher, aoSom }: Props) {
  const raiz = useRef<HTMLElement>(null)
  const trilho = useRef<HTMLDivElement>(null)
  const [atual, setAtual] = useState(0)
  const [projetado, setProjetado] = useState<string | null>(null)
  const ir = (k: number) => {
    const el = trilho.current
    const i = Math.max(0, Math.min(opcoes.length - 1, k))
    el?.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }
  return (
    <section ref={raiz} className="mc mc-projetor" aria-label={titulo} data-projetado={!!projetado || undefined}>
      <MaoFantasma raiz={raiz} trajeto={(r) => GESTOS.deslizar(r.querySelector('.mc-tela'), r.querySelector('.mc-acao'))} />
      <div className="mc-tela">
        <div
          className="mc-trilho"
          ref={trilho}
          onScroll={(e) => {
            const el = e.currentTarget
            const k = Math.round(el.scrollLeft / el.clientWidth)
            if (k !== atual) { setAtual(k); aoSom('toque'); vibrar('toque') }
          }}
        >
          {opcoes.map((o) => (
            <div key={o.id} className="mc-slide" data-id={o.id} data-escolhido={projetado === o.id || undefined}>
              <Foto o={o} />
            </div>
          ))}
        </div>
        <button type="button" className="mc-seta mc-seta-esq" aria-label="Slide anterior" disabled={atual === 0} onClick={() => ir(atual - 1)}><ChevronLeft aria-hidden="true" /></button>
        <button type="button" className="mc-seta mc-seta-dir" aria-label="Próximo slide" disabled={atual === opcoes.length - 1} onClick={() => ir(atual + 1)}><ChevronRight aria-hidden="true" /></button>
      </div>
      <ol className="mc-pontos" aria-hidden="true">{opcoes.map((o, k) => <li key={o.id} data-atual={k === atual || undefined} />)}</ol>
      <button
        type="button"
        className="mc-acao"
        disabled={!!projetado}
        onClick={() => {
          const id = opcoes[atual].id
          setProjetado(id)
          aoSom('escolha')
          vibrar('nivel')
          setTimeout(() => aoEscolher(id), 1100)
        }}
      >
        <Presentation size={19} aria-hidden="true" /> Apresentar este
      </button>
      {projetado && <div className="mc-palmas" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}</div>}
    </section>
  )
}

// ───────────── biblioteca: escolher o plano e carimbar ─────────────
function Carimbo({ titulo, opcoes, aoEscolher, aoSom }: Props) {
  const raiz = useRef<HTMLElement>(null)
  const [marcado, setMarcado] = useState<string | null>(null)
  const [carimbado, setCarimbado] = useState(false)
  return (
    <section ref={raiz} className="mc mc-carimbo" aria-label={titulo} data-carimbado={carimbado || undefined}>
      <MaoFantasma raiz={raiz} atraso={1100} trajeto={(r) => GESTOS.tocar(doMeio(r, '.mc-papel'), r.querySelector('.mc-acao-carimbo'))} />
      <p className="mc-instrucao">{marcado ? 'Agora carimba o plano.' : 'Escolha o plano do grupo.'}</p>
      <div className="mc-cartoes mc-papeis" data-n={opcoes.length}>
        {opcoes.map((o, k) => (
          <button
            key={o.id}
            type="button"
            className="mc-cartao mc-papel"
            data-id={o.id}
            data-marcado={marcado === o.id || undefined}
            data-sumiu={(carimbado && marcado !== o.id) || undefined}
            aria-pressed={marcado === o.id}
            disabled={carimbado}
            style={{ '--i': k } as CSSProperties}
            onClick={() => { setMarcado(o.id); aoSom('toque'); vibrar('toque') }}
          >
            <Foto o={o} />
            {carimbado && marcado === o.id && <span className="mc-tinta" aria-hidden="true">Aprovado</span>}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="mc-acao mc-acao-carimbo"
        disabled={!marcado || carimbado}
        onClick={() => {
          if (!marcado) return
          setCarimbado(true)
          aoSom('item')
          vibrar('desarmar')
          setTimeout(() => aoEscolher(marcado), 1100)
        }}
      >
        <Stamp size={19} aria-hidden="true" /> Carimbar
      </button>
    </section>
  )
}

// ───────────── sala de aula: circular no quadro com o dedo ─────────────
function Quadro({ titulo, opcoes, aoEscolher, aoSom }: Props) {
  const raiz = useRef<HTMLElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const cartoes = useRef(new Map<string, HTMLElement>())
  const traco = useRef<{ x: number; y: number }[]>([])
  const [escolhido, setEscolhido] = useState<string | null>(null)
  useEffect(() => {
    const c = tela.current
    if (!c) return
    const r = c.getBoundingClientRect()
    c.width = r.width * devicePixelRatio
    c.height = r.height * devicePixelRatio
  }, [])
  const desenhar = (x: number, y: number) => {
    const c = tela.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const r = c.getBoundingClientRect()
    const p = { x: (x - r.left) * devicePixelRatio, y: (y - r.top) * devicePixelRatio }
    const ant = traco.current.at(-1)
    traco.current.push({ x, y })
    if (!ant) return
    const a = { x: (ant.x - r.left) * devicePixelRatio, y: (ant.y - r.top) * devicePixelRatio }
    ctx.strokeStyle = '#f7f3e8'
    ctx.lineWidth = 7 * devicePixelRatio
    ctx.lineCap = 'round'
    ctx.globalAlpha = 0.85
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(p.x, p.y); ctx.stroke()
  }
  const escolher = (id: string) => {
    if (escolhido) return
    setEscolhido(id)
    aoSom('escolha')
    vibrar('item')
    setTimeout(() => aoEscolher(id), 900)
  }
  return (
    <section ref={raiz} className="mc mc-quadro" aria-label={titulo}>
      <MaoFantasma raiz={raiz} atraso={1100} trajeto={(r) => GESTOS.circular(doMeio(r, '.mc-licao'))} />
      <p className="mc-instrucao">Circule no quadro como você ensinaria.</p>
      <div className="mc-lousa">
        <div className="mc-cartoes mc-licoes" data-n={opcoes.length}>
          {opcoes.map((o, k) => (
            <button
              key={o.id}
              ref={(el) => { if (el) cartoes.current.set(o.id, el); else cartoes.current.delete(o.id) }}
              type="button"
              className="mc-cartao mc-licao"
              data-id={o.id}
              data-escolhido={escolhido === o.id || undefined}
              style={{ '--i': k } as CSSProperties}
              onClick={() => escolher(o.id)}
            >
              <Foto o={o} />
            </button>
          ))}
        </div>
        <canvas
          ref={tela}
          className="mc-giz"
          aria-hidden="true"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); traco.current = []; desenhar(e.clientX, e.clientY); aoSom('carga') }}
          onPointerMove={(e) => { if (traco.current.length) { desenhar(e.clientX, e.clientY); if (traco.current.length % 6 === 0) aoSom('carga') } }}
          onPointerUp={(e) => {
            const pts = traco.current
            traco.current = []
            if (pts.length < 4) {
              // toque simples: escolhe o cartão debaixo do dedo
              for (const [id, el] of cartoes.current) { const r = el.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) escolher(id) }
              return
            }
            // o cartão com mais pontos do traço por perto é o circulado
            let melhor: string | null = null
            let maior = 0
            for (const [id, el] of cartoes.current) {
              const r = el.getBoundingClientRect()
              const n = pts.filter((q) => q.x > r.left - 24 && q.x < r.right + 24 && q.y > r.top - 24 && q.y < r.bottom + 24).length
              if (n > maior) { maior = n; melhor = id }
            }
            if (melhor && maior >= pts.length * 0.5) escolher(melhor)
          }}
        />
      </div>
    </section>
  )
}

// ───────────── terraço: girar a antena até o sinal pegar ─────────────
export function Antena({ aoConcluir, aoSom }: { aoConcluir: () => void; aoSom: (e: 'toque' | 'carga' | 'item') => void }) {
  const raiz = useRef<HTMLDivElement>(null)
  const [angulo, setAngulo] = useState(-70)
  const [alvo] = useState(() => 40 + Math.random() * 60)
  const [pegou, setPegou] = useState(false)
  const centro = useRef<{ x: number; y: number } | null>(null)
  const inicio = useRef<{ a: number; base: number } | null>(null)
  const firme = useRef(0)
  const sinal = Math.max(0, 1 - Math.abs(angulo - alvo) / 70)
  // por referência: o pai re-renderiza a cada letra do balão e não pode reiniciar a trava
  const fim = useRef(aoConcluir)
  fim.current = aoConcluir
  const som = useRef(aoSom)
  som.current = aoSom
  const perto = sinal > 0.86
  useEffect(() => {
    if (pegou || !perto) return
    // perto do sinal: o ponteiro "gruda" (ímã) e a antena trava em seguida
    firme.current = window.setTimeout(() => { setAngulo(alvo); setPegou(true); som.current('item'); vibrar('nivel'); setTimeout(() => fim.current(), 1100) }, 300)
    return () => clearTimeout(firme.current)
  }, [perto, pegou, alvo])
  const barras = Math.round(sinal * 5)
  return (
    <div ref={raiz} className="mc-antena" data-pegou={pegou || undefined}>
      {!pegou && <MaoFantasma raiz={raiz} trajeto={(r) => GESTOS.girar(r.querySelector('.mc-dial'))} />}
      <p className="mc-instrucao">{pegou ? 'Sinal no bairro todo!' : 'Gire a antena até o sinal pegar.'}</p>
      <div
        className="mc-dial"
        role="slider"
        aria-label="Direção da antena"
        aria-valuemin={-90}
        aria-valuemax={180}
        aria-valuenow={Math.round(angulo)}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') setAngulo((a) => Math.min(180, a + 6)); if (e.key === 'ArrowLeft') setAngulo((a) => Math.max(-90, a - 6)) }}
        onPointerDown={(e) => {
          if (pegou) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const r = e.currentTarget.getBoundingClientRect()
          centro.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
          inicio.current = { a: Math.atan2(e.clientY - centro.current.y, e.clientX - centro.current.x), base: angulo }
        }}
        onPointerMove={(e) => {
          if (!centro.current || !inicio.current || pegou) return
          const a = Math.atan2(e.clientY - centro.current.y, e.clientX - centro.current.x)
          let d = ((a - inicio.current.a) * 180) / Math.PI
          if (d > 180) d -= 360
          if (d < -180) d += 360
          const novo = Math.max(-90, Math.min(180, inicio.current.base + d))
          if (Math.floor(novo / 12) !== Math.floor(angulo / 12)) { aoSom('carga'); vibrar('toque') }
          setAngulo(novo)
        }}
        onPointerUp={() => { centro.current = null; inicio.current = null }}
      >
        <span className="mc-dial-ponteiro" style={{ rotate: `${angulo}deg` }} aria-hidden="true"><i /></span>
        <span className="mc-dial-centro" aria-hidden="true" />
      </div>
      <div className="mc-sinal" aria-label={`Sinal: ${barras} de 5`}>
        {Array.from({ length: 5 }, (_, k) => <i key={k} data-on={k < barras || undefined} style={{ height: `${10 + k * 7}px` }} />)}
      </div>
    </div>
  )
}
