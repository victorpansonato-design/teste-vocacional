/**
 * "Toda carreira começou com um sonho": carrossel de capas (a história da área da pessoa primeiro) e
 * o leitor em quadrinhos (4 quadros, toque à direita avança, à esquerda volta, como os stories).
 * As histórias são ilustrativas (a tela diz isso); o texto está em ./historias.ts.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, X } from 'lucide-react'
import { CURSOS } from '../teste/cursos'
import type { Area } from '../teste/decisoes'
import { AREA_VISUAL } from './areas'
import { arteDaHistoria, historiasPara, type Historia } from './historias'
import './historias.css'

const urlDoCurso = (nome: string) => CURSOS.find((c) => c.nome === nome)?.url ?? null

export function Historias({ areas }: { areas: Area[] }) {
  const [destaque, ...outras] = historiasPara(areas)
  const [aberta, setAberta] = useState<Historia | null>(null)
  const cor = AREA_VISUAL[destaque.area]
  return (
    <>
      {/* a história da área da pessoa: uma página de HQ aberta, lida rolando (sem tocar nem arrastar) */}
      <section className="rs-bloco hs" aria-labelledby="hs-titulo" style={{ '--cor': cor.cor, '--tinta': cor.tinta } as CSSProperties}>
        <h3 id="hs-titulo">Alguém que começou como você</h3>
        <p className="rs-ajuda">Uma história ilustrativa de quem escolheu {destaque.curso}.</p>
        <ol className="hs-pagina" aria-label={`História de ${destaque.nome}`}>
          {destaque.quadros.map((q, k) => (
            <li key={k} style={{ '--i': k } as CSSProperties}>
              <Quadro h={destaque} n={(k + 1) as 1 | 2 | 3 | 4} />
              <p>{q}</p>
            </li>
          ))}
        </ol>
        {urlDoCurso(destaque.curso) && (
          <a className="hs-pagina-link" href={urlDoCurso(destaque.curso)!} target="_blank" rel="noopener noreferrer">
            Conhecer {destaque.curso} <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
      </section>

      {/* as outras: grade de retratos, sem rolagem lateral; um toque abre o leitor */}
      <section className="rs-bloco hs" aria-labelledby="hs-mais">
        <h3 id="hs-mais">Algumas histórias</h3>
        <p className="rs-ajuda">Todo mundo começou com um sonho. Toque para ler.</p>
        <ul className="hs-grade">
          {outras.map((h, k) => (
            <li key={h.id} style={{ '--cor': AREA_VISUAL[h.area].cor, '--i': k } as CSSProperties}>
              <button type="button" onClick={() => setAberta(h)} aria-label={`Ler a história de ${h.nome}, ${h.curso}`}>
                <Retrato h={h} />
                <strong>{h.nome}</strong>
                <span>{h.curso}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {/* no body: a tela de resultado tem transformação (animação de entrada), que prenderia o fixed */}
      {aberta && createPortal(<Leitor h={aberta} aoFechar={() => setAberta(null)} />, document.body)}
    </>
  )
}

function Quadro({ h, n }: { h: Historia; n: 1 | 2 | 3 | 4 }) {
  const [falhou, setFalhou] = useState(false)
  return falhou
    ? <span className="hs-pagina-arte hs-sem-arte" aria-hidden="true">{h.nome[0]}</span>
    : <img className="hs-pagina-arte" src={arteDaHistoria(h.id, n)} alt="" loading="lazy" onError={() => setFalhou(true)} />
}

function Retrato({ h }: { h: Historia }) {
  const [falhou, setFalhou] = useState(false)
  return falhou
    ? <span className="hs-retrato hs-sem-arte" aria-hidden="true">{h.nome[0]}</span>
    : <img className="hs-retrato" src={arteDaHistoria(h.id, 'retrato')} alt="" loading="lazy" onError={() => setFalhou(true)} />
}

function Leitor({ h, aoFechar }: { h: Historia; aoFechar: () => void }) {
  const [q, setQ] = useState(0)
  const [semArte, setSemArte] = useState<Set<number>>(new Set())
  const url = urlDoCurso(h.curso)
  const ultimo = q === h.quadros.length - 1
  // os próximos quadros já baixam
  useEffect(() => { for (const n of [1, 2, 3, 4] as const) new Image().src = arteDaHistoria(h.id, n) }, [h.id])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar()
      if (e.key === 'ArrowRight') setQ((x) => Math.min(h.quadros.length - 1, x + 1))
      if (e.key === 'ArrowLeft') setQ((x) => Math.max(0, x - 1))
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [h, aoFechar])
  return (
    <div className="hs-leitor" role="dialog" aria-modal="true" aria-label={`História de ${h.nome}`} style={{ '--cor': AREA_VISUAL[h.area].cor } as CSSProperties}>
      <ol className="hs-barras" aria-hidden="true">
        {h.quadros.map((_, k) => <li key={k} data-feito={k <= q || undefined} />)}
      </ol>
      <button type="button" className="hs-fechar" aria-label="Fechar a história" onClick={aoFechar}><X size={22} aria-hidden="true" /></button>
      <figure key={q} className="hs-quadro">
        {semArte.has(q)
          ? <div className="hs-quadro-arte hs-sem-arte" aria-hidden="true">{h.nome}</div>
          : <img className="hs-quadro-arte" src={arteDaHistoria(h.id, (q + 1) as 1 | 2 | 3 | 4)} alt="" onError={() => setSemArte((s) => new Set(s).add(q))} />}
        <figcaption className="hs-legenda" aria-live="polite">{h.quadros[q]}</figcaption>
      </figure>
      {/* toque à esquerda volta, à direita avança */}
      <button type="button" className="hs-zona hs-zona-esq" aria-label="Quadro anterior" onClick={() => setQ((x) => Math.max(0, x - 1))} disabled={q === 0} />
      <button type="button" className="hs-zona hs-zona-dir" aria-label="Próximo quadro" onClick={() => (ultimo ? undefined : setQ((x) => x + 1))} disabled={ultimo} />
      {ultimo && (
        <div className="hs-fim">
          {url && <a className="hs-curso-link" href={url} target="_blank" rel="noopener noreferrer">Conhecer {h.curso} <ArrowUpRight size={17} aria-hidden="true" /></a>}
          <button type="button" className="hs-voltar" onClick={aoFechar}>Voltar ao resultado</button>
        </div>
      )}
      <p className="hs-aviso">História ilustrativa</p>
    </div>
  )
}
