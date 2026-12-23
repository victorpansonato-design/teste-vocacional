/**
 * O Wrapped do teste: cartões verticais como stories (referência: Spotify Wrapped, feito em Rive).
 * Toque à direita avança, à esquerda volta, segurar pausa. Cada cartão revela uma parte do resultado e
 * o penúltimo veste o personagem com a roupa da área que mais combinou. O último é o cartão dos Stories.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, ChevronsRight, Download, Share2, Users, Volume2, VolumeX, X } from 'lucide-react'
import type { Area } from '../teste/decisoes'
import { NOMES_TIPOS } from '../teste/diagnostico'
import { decisoesDa, type EdicaoId } from '../teste/edicoes'
import { primeiroNomeSalvo } from '@/progresso/salvo'
import type { PersonagemId } from '../EscolhaPersonagem'
import { AREA_VISUAL, urlOutfit, versao } from './areas'
import type { Resumo } from './resumo'
import type { Item } from '../jogador/jogador'
import { CartaItem } from '../jogador/Ficha'
import './wrapped.css'

type Props = {
  /** No teste rápido o resultado abre no primeiro cartão, e são menos cartões. */
  edicao?: EdicaoId
  resumo: Resumo
  personagem: PersonagemId
  nome: string
  area: Area
  aoTrocarArea: (a: Area) => void
  /** Cartão dos Stories já gerado (URL para a prévia e o arquivo para compartilhar). */
  cartao: { url: string; blob: Blob } | null
  aoCompartilhar: () => void
  aoBaixar: () => void
  aviso: string
  aoCursos: () => void
  aoSom?: (efeito: 'toque' | 'revelar' | 'escolha') => void
  /** Itens juntados nas salas e sapinhos achados (a partida; nos resultados salvos antigos pode faltar). */
  itens?: Item[]
  sapos?: number
  /** Avisa a troca de cartão (a música muda junto). */
  aoCartao?: (c: CartaoId) => void
  /** Primeiro toque: na prévia, é ele que destrava o áudio. */
  aoToque?: () => void
  mudo?: boolean
  aoAlternarSom?: () => void
  /** "Jogue e compare comigo": nome de quem convidou (se veio por convite) e o que abre a dupla/QR. */
  amigo?: string | null
  aoAmigo?: () => void
}

export const CARTOES = ['predio', 'marcantes', 'jeito', 'cursos', 'inventario', 'visual', 'compartilhar'] as const
export type CartaoId = (typeof CARTOES)[number]
/** No evento (/uni), quem acabou de mandar os dados quer o resultado: ele vem primeiro, e o resto é curto. */
const CARTOES_UNI: readonly CartaoId[] = ['cursos', 'marcantes', 'visual', 'compartilhar']
export const cartoesDa = (edicao?: EdicaoId): readonly CartaoId[] => (edicao === 'uni' ? CARTOES_UNI : CARTOES)
/** O primeiro cartão do /uni tem mais o que ler (e uma seta para seguir quando quiser). */
const DURACAO_RESULTADO = 15000
/** Tempo de cada cartão; null espera a pessoa (vestir o personagem, compartilhar). */
const DURACAO: Record<CartaoId, number | null> = { predio: 6500, marcantes: 8000, jeito: 9000, cursos: 9500, inventario: 7500, visual: 9000, compartilhar: null }

export function Wrapped(props: Props) {
  const { aoCursos, aoSom, aoCartao, aoToque, mudo, aoAlternarSom, edicao } = props
  const uni = edicao === 'uni'
  const cartoes = cartoesDa(edicao)
  const [i, setI] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [vestido, setVestido] = useState(false)
  const toque = useRef<{ t: number; x: number } | null>(null)
  const atual = cartoes[i]
  // o cartão "visual" só corre depois que o personagem é vestido
  const duracao = atual === 'visual' && !vestido ? null : uni && atual === 'cursos' ? DURACAO_RESULTADO : DURACAO[atual]

  useEffect(() => { aoCartao?.(atual) }, [atual, aoCartao])

  const avancar = () => { if (i < cartoes.length - 1) { setI(i + 1); aoSom?.('toque') } }
  const voltar = () => { if (i > 0) setI(i - 1) }

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') avancar()
      else if (e.key === 'ArrowLeft') voltar()
      else if (e.key === 'Escape') aoCursos()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  })

  const fundo = atual === 'visual' || atual === 'compartilhar' ? AREA_VISUAL[props.area] : null

  return (
    <section
      className="wr"
      data-cartao={atual}
      data-edicao={edicao}
      aria-roledescription="stories"
      aria-label="Seu resultado em cartões"
      style={fundo ? ({ '--wr-fundo': fundo.cor, '--wr-tinta': fundo.tinta, '--wr-apoio': fundo.apoio } as CSSProperties) : undefined}
      onPointerDownCapture={() => aoToque?.()}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return
        toque.current = { t: performance.now(), x: e.clientX }
        setPausado(true)
      }}
      onPointerUp={(e) => {
        const t = toque.current
        toque.current = null
        setPausado(false)
        if (!t || performance.now() - t.t > 320) return
        // pela coluna do cartão, não pela janela: no computador ela fica no centro
        const r = e.currentTarget.querySelector('.wr-cartao')!.getBoundingClientRect()
        if (e.clientX - r.left < r.width * 0.3) voltar()
        else avancar()
      }}
      onPointerCancel={() => { toque.current = null; setPausado(false) }}
    >
      <header className="wr-topo">
        <ol className="wr-barrinhas" aria-hidden="true">
          {cartoes.map((c, k) => (
            <li key={c} data-estado={k < i ? 'feito' : k === i ? 'agora' : undefined}>
              {k === i && duracao && (
                <i
                  key={`${c}-${vestido}`}
                  style={{ animationDuration: `${duracao}ms`, animationPlayState: pausado ? 'paused' : 'running' }}
                  onAnimationEnd={avancar}
                />
              )}
            </li>
          ))}
        </ol>
        {aoAlternarSom && (
          <button type="button" className="wr-som" aria-label={mudo ? 'Ativar som' : 'Silenciar som'} onClick={aoAlternarSom}>
            {mudo ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
          </button>
        )}
        <button type="button" className="wr-pular" onClick={aoCursos}>
          {i === cartoes.length - 1 ? 'Fechar' : 'Pular'} {uni && i < cartoes.length - 1 ? <ChevronsRight size={18} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
        </button>
      </header>

      <div className="wr-cartao" key={atual} aria-live="polite">
        {atual === 'predio' && <Predio {...props} />}
        {atual === 'marcantes' && <Marcantes {...props} />}
        {atual === 'jeito' && <Jeito {...props} />}
        {atual === 'cursos' && (uni ? <TopCursos {...props} aoAvancar={avancar} /> : <Cursos {...props} />)}
        {atual === 'inventario' && <Inventario {...props} />}
        {atual === 'visual' && <Visual {...props} vestido={vestido} aoVestir={() => { setVestido(true); aoSom?.('revelar') }} />}
        {atual === 'compartilhar' && <Compartilhar {...props} />}
      </div>
      <p className="sr-only">Cartão {i + 1} de {cartoes.length}. Toque à direita para avançar e à esquerda para voltar.</p>
    </section>
  )
}

/** Número que conta até o valor (como as estatísticas do Wrapped). */
function Contador({ ate, atraso = 0 }: { ate: number; atraso?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf = 0
    const inicio = performance.now() + atraso
    const passo = (agora: number) => {
      const t = Math.min(1, Math.max(0, (agora - inicio) / 900))
      setN(Math.round(ate * (1 - (1 - t) ** 3)))
      if (t < 1) raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [ate, atraso])
  return <>{n}</>
}

function Predio({ nome, resumo }: Props) {
  return (
    <div className="wr-c wr-predio">
      <p className="wr-sobre">Missão cumprida</p>
      <h2 className="wr-titulo">{nome} e você acenderam o prédio inteiro.</h2>
      <figure className="wr-mapa"><img src="/jogo/abertura/salas/mapa-aceso.webp" alt="O prédio em corte, com todas as salas acesas." /></figure>
      <ul className="wr-numeros">
        <li style={{ '--i': 0 } as CSSProperties}><b><Contador ate={resumo.decisoes} atraso={700} /></b> decisões</li>
        <li style={{ '--i': 1 } as CSSProperties}><b><Contador ate={resumo.decisoes - 1} atraso={1000} /></b> salas acesas</li>
        <li style={{ '--i': 2 } as CSSProperties}><b>1</b> botão pra Dona Cida</li>
      </ul>
    </div>
  )
}

function Marcantes({ resumo }: Props) {
  return (
    <div className="wr-c wr-marcantes">
      <p className="wr-sobre">No caminho</p>
      <h2 className="wr-titulo">As escolhas que mais falaram de você</h2>
      <ol className="wr-fotos">
        {resumo.marcantes.map((m, k) => (
          <li key={m.id} style={{ '--i': k } as CSSProperties}>
            <img src={m.foto} alt="" />
            <span className="wr-foto-sala">{m.sala}</span>
            <strong>{m.rotulo}</strong>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Jeito({ resumo }: Props) {
  const { perfil } = resumo
  const titulo = perfil.equilibrado ? 'Muitas portas abertas' : NOMES_TIPOS[perfil.ordem[0]].nome
  const frase = perfil.equilibrado
    ? 'Suas escolhas passaram por vários jeitos de resolver, sem um só que mande.'
    : NOMES_TIPOS[perfil.ordem[0]].frase
  return (
    <div className="wr-c wr-jeito">
      <div className="wr-aneis" aria-hidden="true" />
      <p className="wr-sobre">Seu jeito de resolver é</p>
      <h2 className="wr-gigante">
        {titulo.split(' ').map((p, k) => <span key={k} style={{ '--i': k } as CSSProperties}>{p}</span>)}
      </h2>
      <p className="wr-frase">{frase}</p>
      <ol className="wr-barras" aria-label="Seus seis jeitos de resolver">
        {perfil.ordem.map((t, k) => (
          <li key={t} style={{ '--i': k, '--v': Math.max(0.06, perfil.tipos[t]) } as CSSProperties} data-forte={k < 2 || undefined}>
            <span className="wr-barra" aria-hidden="true" />
            <b>{NOMES_TIPOS[t].nome}</b>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * O primeiro cartão do teste rápido já é o resultado: o curso que mais combina, grande, com a foto que a
 * pessoa escolheu e o porquê; logo abaixo, o 2º e o 3º.
 */
function TopCursos({ resumo, edicao, aoAvancar }: Props & { aoAvancar: () => void }) {
  const [primeiro, ...outros] = resumo.sugestoes.slice(0, 3)
  const quem = primeiroNomeSalvo()
  if (!primeiro) return null
  const porque = primeiro.porques[0]
  const foto = decisoesDa(edicao).flatMap((d) => d.opcoes).find((o) => o.evidencia === porque)?.foto ?? resumo.marcantes[0]?.foto
  const visual = AREA_VISUAL[primeiro.curso.area]
  return (
    <div className="wr-c wr-top">
      <p className="wr-sobre">{quem ? `Resultado de ${quem}` : 'Seu resultado'}</p>
      <h2 className="wr-titulo">Os cursos que têm a sua cara</h2>
      <ol>
        <li className="wr-top-1" style={{ '--cor': visual.cor, '--tinta': visual.tinta } as CSSProperties}>
          {foto && <figure><img src={foto} alt="" /></figure>}
          <span className="wr-top-selo">Mais combina com você</span>
          <div>
            <span className="wr-pos" aria-hidden="true">1</span>
            <span className="wr-curso"><strong>{primeiro.curso.nome}</strong><small>{visual.nome}</small></span>
          </div>
          {porque && <p>{porque}</p>}
        </li>
        {outros.map((s, k) => (
          <li key={s.curso.id} className="wr-top-n" style={{ '--i': k, '--cor': AREA_VISUAL[s.curso.area].cor } as CSSProperties}>
            <span className="wr-pos" aria-hidden="true">{k + 2}</span>
            <span className="wr-curso"><strong>{s.curso.nome}</strong><small>{AREA_VISUAL[s.curso.area].nome}</small></span>
          </li>
        ))}
      </ol>
      <button type="button" className="wr-seta" aria-label="Próximo cartão" onClick={aoAvancar}><ArrowRight size={30} strokeWidth={2.75} aria-hidden="true" /></button>
    </div>
  )
}

function Cursos({ resumo }: Props) {
  const top = resumo.sugestoes.slice(0, 3)
  return (
    <div className="wr-c wr-cursos">
      <p className="wr-sobre">Na Anchieta</p>
      <h2 className="wr-titulo">Seus cursos que mais combinam</h2>
      <ol className="wr-ranking">
        {top.map((s, k) => (
          <li key={s.curso.id} data-primeiro={k === 0 || undefined} style={{ '--i': top.length - 1 - k, '--cor': AREA_VISUAL[s.curso.area].cor } as CSSProperties}>
            <span className="wr-pos">{k + 1}</span>
            <span className="wr-curso">
              <strong>{s.curso.nome}</strong>
              <small>{AREA_VISUAL[s.curso.area].nome}</small>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Inventario({ itens = [], sapos, nome }: Props) {
  return (
    <div className="wr-c wr-inventario">
      <p className="wr-sobre">No caminho</p>
      <h2 className="wr-titulo">O que {nome} juntou em cada sala</h2>
      <ul className="wr-itens">
        {itens.slice(0, 8).map((it, k) => (
          <li key={it.id} style={{ '--i': k } as CSSProperties}><CartaItem item={it} /></li>
        ))}
      </ul>
      <ul className="wr-conquistas">
        <li style={{ '--i': 0 } as CSSProperties}><b>100%</b> Dona Cida protegida</li>
        {typeof sapos === 'number' && <li style={{ '--i': 1 } as CSSProperties}><b>{sapos}/8</b> {sapos === 8 ? 'sapinhos: achou todos!' : 'sapinhos de capelo achados'}</li>}
      </ul>
    </div>
  )
}

function Outfit({ personagem, area, nome, className }: { personagem: PersonagemId; area: Area; nome: string; className?: string }) {
  const [falhou, setFalhou] = useState(false)
  useEffect(() => setFalhou(false), [personagem, area])
  if (falhou) return <span className={`${className ?? ''} wr-sem-outfit`} role="img" aria-label={nome}>{nome[0]}</span>
  return (
    <img
      className={className}
      src={urlOutfit(personagem, area)}
      alt={`${nome} com ${AREA_VISUAL[area].roupa}.`}
      onError={() => setFalhou(true)}
      draggable={false}
    />
  )
}

function Visual({ edicao, resumo, personagem, nome, area, aoTrocarArea, aoSom, vestido, aoVestir }: Props & { vestido: boolean; aoVestir: () => void }) {
  return (
    <div className="wr-c wr-visual" data-vestido={vestido}>
      <p className="wr-sobre">{vestido ? (edicao === 'uni' ? 'Montado com o que você escolheu' : 'Montado com o que você juntou') : `E se ${nome} já estivesse lá?`}</p>
      <div className="wr-vitrine">
        <div className="wr-raios" aria-hidden="true" />
        <Outfit key={`${personagem}-${area}`} personagem={personagem} area={area} nome={nome} className="wr-outfit" />
        {vestido && <span key={`clarao-${area}`} className="wr-clarao" aria-hidden="true" />}
        {!vestido && (
          <button type="button" className="wr-vestir" onClick={aoVestir}>Vestir {nome}</button>
        )}
      </div>
      {vestido && (
        <>
          <h2 className="wr-titulo wr-versao">{nome}, {versao(area, personagem)}</h2>
          {resumo.areas.length > 1 && (
            <div className="wr-trocar" role="group" aria-label="Experimentar outra área">
              {resumo.areas.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={a === area}
                  style={{ '--cor': AREA_VISUAL[a].cor } as CSSProperties}
                  onClick={() => { aoTrocarArea(a); aoSom?.('escolha') }}
                >
                  {AREA_VISUAL[a].nome}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Compartilhar({ cartao, aoCompartilhar, aoBaixar, aoCursos, aviso, nome, amigo, aoAmigo }: Props) {
  return (
    <div className="wr-c wr-compartilhar">
      <figure className="wr-poster">
        {cartao ? <img src={cartao.url} alt={`Cartão do resultado de ${nome} para os Stories.`} /> : <span className="wr-gerando">Montando seu cartão…</span>}
      </figure>
      <div className="wr-acoes">
        <button type="button" className="wr-stories" onClick={aoCompartilhar} disabled={!cartao}>
          <IconeStories /> Compartilhar nos Stories
        </button>
        <div className="wr-acoes-linha">
          <button type="button" onClick={aoBaixar} disabled={!cartao}><Download size={18} aria-hidden="true" /> Salvar</button>
          <button type="button" className="wr-ver-cursos" onClick={aoCursos}>Ver meus cursos <ArrowRight size={18} aria-hidden="true" /></button>
        </div>
        {aoAmigo && (
          <button type="button" className="wr-amigo" onClick={aoAmigo}>
            <Users size={18} aria-hidden="true" /> {amigo ? `Ver a dupla com ${amigo}` : 'Comparar com um amigo'}
          </button>
        )}
        <p className="wr-aviso" role="status">{aviso}</p>
      </div>
    </div>
  )
}

function IconeStories() {
  return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  ) : <Share2 size={20} aria-hidden="true" />
}
