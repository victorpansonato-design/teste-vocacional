/**
 * "Jogue e compare comigo". Duas telas:
 * - ConvidarAmigo: o QR (para o amigo do lado apontar a câmera, como no Uni por um dia) e o link
 *   para mandar a quem está longe.
 * - Dupla: os dois lado a lado, com a sintonia, o jeito de cada um, o que têm em comum e um curso
 *   que junta os dois.
 */
import { useMemo, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Check, Link2, Share2, X } from 'lucide-react'
import { renderSVG } from 'uqr'
import { NOMES_TIPOS } from '../teste/diagnostico'
import { linkDoConvite, type Convite } from './convite'
import { comparar } from './comparar'
import { AREA_VISUAL, urlOutfit } from './areas'
import { resumir } from './resumo'
import { CURSOS } from '../teste/cursos'
import { decisoesDa } from '../teste/edicoes'
import './amigo.css'

const resumoDe = (c: Convite) => resumir(c.respostas, CURSOS, decisoesDa(c.edicao))

export function ConvidarAmigo({ convite, aoFechar }: { convite: Convite; aoFechar: () => void }) {
  const uni = convite.edicao === 'uni'
  const link = useMemo(() => linkDoConvite(convite), [convite])
  const qr = useMemo(() => renderSVG(link, { border: 2, pixelSize: 1, blackColor: '#07162f', whiteColor: '#ffffff' }), [link])
  const [copiado, setCopiado] = useState(false)
  const mandar = async () => {
    const dados = { title: 'Teste vocacional UniAnchieta', text: `${convite.nome} te chamou: ${uni ? 'faz' : 'joga'} o teste vocacional e compara com o meu resultado!`, url: link }
    try {
      if (navigator.share) { await navigator.share(dados); return }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
    try { await navigator.clipboard.writeText(link); setCopiado(true) } catch { /* sem clipboard */ }
  }
  return createPortal(
    <div className="am-fundo" onClick={aoFechar} onPointerDown={(e) => e.stopPropagation()}>
      <section className="am-folha" role="dialog" aria-modal="true" aria-labelledby="am-titulo" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="am-fechar" aria-label="Fechar" onClick={aoFechar}><X size={20} aria-hidden="true" /></button>
        <h2 id="am-titulo">Compare com um amigo</h2>
        <p>Seu amigo aponta a câmera, {uni ? 'faz o teste' : 'joga'} e vocês descobrem a sintonia da dupla.</p>
        <figure className="am-qr" aria-label="QR code do convite" dangerouslySetInnerHTML={{ __html: qr }} />
        <button type="button" className="am-mandar" onClick={mandar}>
          {copiado ? <><Check size={18} aria-hidden="true" /> Link copiado</> : <><Share2 size={18} aria-hidden="true" /> Mandar o link</>}
        </button>
        <p className="am-privado"><Link2 size={13} aria-hidden="true" /> O link leva só seu primeiro nome e suas escolhas {uni ? 'no teste' : 'no jogo'}.</p>
      </section>
    </div>,
    document.body,
  )
}

type Jogador = Convite

export function Dupla({ eu, amigo, aoFechar, aoOutro, rotuloFechar = 'Fechar' }: { eu: Jogador; amigo: Jogador; aoFechar: () => void; aoOutro?: () => void; rotuloFechar?: string }) {
  const [meu, dele] = useMemo(() => [resumoDe(eu), resumoDe(amigo)], [eu, amigo])
  const c = useMemo(() => comparar(meu, dele), [meu, dele])
  const frase = c.meu === c.dele
    ? `Os dois resolvem pelo mesmo jeito: ${NOMES_TIPOS[c.meu].nome.toLowerCase()}.`
    : c.emComum.length
      ? `Jeitos diferentes, mas os dois têm ${NOMES_TIPOS[c.emComum[0]].nome.toLowerCase()} forte.`
      : 'Jeitos que se completam: o que falta em um, sobra no outro.'
  const lado = (j: Jogador, r: typeof meu, k: number) => {
    const vis = AREA_VISUAL[r.area]
    return (
      <figure className="am-lado" style={{ '--cor': vis.cor, '--tinta': vis.tinta, '--k': k } as CSSProperties}>
        <img src={urlOutfit(j.personagem, r.area)} alt="" />
        <figcaption>
          <strong>{j.nome}</strong>
          <span>{NOMES_TIPOS[r.perfil.ordem[0]].nome}</span>
        </figcaption>
      </figure>
    )
  }
  return createPortal(
    <div className="am-fundo am-fundo-dupla" onPointerDown={(e) => e.stopPropagation()}>
      <section className="am-dupla" role="dialog" aria-modal="true" aria-labelledby="am-dupla-titulo">
        <p className="am-sobre">A dupla</p>
        <h2 id="am-dupla-titulo">{eu.nome} + {amigo.nome}</h2>
        <div className="am-lados">
          {lado(eu, meu, 0)}
          <div className="am-sintonia" aria-label={`${c.sintonia}% de sintonia`}>
            <b>{c.sintonia}%</b>
            <span>de sintonia</span>
          </div>
          {lado(amigo, dele, 1)}
        </div>
        <p className="am-frase">{frase}</p>
        {c.cursoDaDupla && (
          <p className="am-curso">
            <span>Um curso que junta os dois jeitos</span>
            <strong>{c.cursoDaDupla.nome}</strong>
          </p>
        )}
        <button type="button" className="am-mandar" onClick={aoFechar}>{rotuloFechar}</button>
        {aoOutro && <button type="button" className="am-outro" onClick={aoOutro}>Comparar com outro amigo</button>}
      </section>
    </div>,
    document.body,
  )
}
