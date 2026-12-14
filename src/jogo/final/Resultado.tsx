/**
 * A tela de cursos (depois do Wrapped). Ordem de leitura: quem você é (capa com o personagem vestido),
 * o que isso quer dizer (os seis jeitos de resolver), o que fazer com isso (cursos, com o porquê e o
 * link oficial) e por onde continuar explorando. Afinidade, não sentença.
 */
import { useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check, ChevronDown, Play, RotateCcw, Share2, Users } from 'lucide-react'
import type { Area } from '../teste/decisoes'
import { NOMES_TIPOS } from '../teste/diagnostico'
import type { PersonagemId } from '../EscolhaPersonagem'
import { AREA_VISUAL, urlOutfit, versao } from './areas'
import type { Resumo } from './resumo'
import { Historias } from './CarrosselHistorias'
import './resultado.css'

type Props = {
  resumo: Resumo
  personagem: PersonagemId
  nome: string
  area: Area
  aoRewrapped: () => void
  aoCompartilhar: () => void
  aviso: string
  aoRever: () => void
  aoSair: () => void
  amigo?: string | null
  aoAmigo?: () => void
}

const GRAU: Record<string, string> = { bacharelado: 'Bacharelado', 'tecnólogo': 'Tecnólogo', licenciatura: 'Licenciatura' }

export function Resultado({ resumo, personagem, nome, area, aoRewrapped, aoCompartilhar, aviso, aoRever, aoSair, amigo, aoAmigo }: Props) {
  const { perfil, sugestoes, explorar } = resumo
  const vis = AREA_VISUAL[area]
  const titulo = perfil.equilibrado ? 'Muitas portas abertas' : NOMES_TIPOS[perfil.ordem[0]].nome
  const frase = perfil.equilibrado
    ? 'Suas escolhas passaram por vários jeitos de resolver, sem um só que mande. Dá para explorar mais de uma área antes de decidir.'
    : `${NOMES_TIPOS[perfil.ordem[0]].frase} Em segundo lugar vem ${NOMES_TIPOS[perfil.ordem[1]].nome.toLowerCase()}.`
  const topo = sugestoes[0]?.afinidade ?? 0
  const [semFoto, setSemFoto] = useState(false)

  return (
    <section className="rs" aria-labelledby="rs-titulo">
      <header className="rs-capa" style={{ '--cor': vis.cor, '--tinta': vis.tinta, '--apoio': vis.apoio } as CSSProperties}>
        <div className="rs-capa-texto">
          <p className="rs-sobre">Seu jeito de resolver</p>
          <h2 id="rs-titulo">{titulo}</h2>
          <p className="rs-capa-frase">{frase}</p>
          <div className="rs-capa-acoes">
            <button type="button" onClick={aoCompartilhar}><Share2 size={17} aria-hidden="true" />Compartilhar</button>
            <button type="button" onClick={aoRewrapped}><Play size={16} aria-hidden="true" />Rever cartões</button>
            {aoAmigo && <button type="button" className="rs-amigo" onClick={aoAmigo}><Users size={16} aria-hidden="true" />{amigo ? `Você + ${amigo}` : 'Comparar'}</button>}
          </div>
          <p className="rs-aviso" role="status">{aviso}</p>
        </div>
        {!semFoto && (
          <figure className="rs-capa-figura">
            <img src={urlOutfit(personagem, area)} alt={`${nome} com ${vis.roupa}.`} onError={() => setSemFoto(true)} />
            <figcaption>{nome}, {versao(area, personagem)}</figcaption>
          </figure>
        )}
      </header>

      <div className="rs-papel">
        <section className="rs-bloco" aria-labelledby="rs-cursos">
          <h3 id="rs-cursos">Cursos que combinam com você</h3>
          <p className="rs-ajuda">Do que mais combina para o que menos, a partir das suas {resumo.decisoes} decisões.</p>
          <ol className="rs-cursos">
            {sugestoes.map(({ curso, porques, afinidade }, k) => {
              const a = AREA_VISUAL[curso.area]
              const selo = k === 0 ? 'Mais combina' : afinidade >= topo - 0.04 ? 'Combina muito' : 'Combina bem'
              return (
                <li key={curso.id} data-destaque={k === 0 || undefined} style={{ '--cor': a.cor, '--i': k } as CSSProperties}>
                  <div className="rs-curso-topo">
                    <span className="rs-area">{a.nome}</span>
                    <span className="rs-selo">{selo}</span>
                  </div>
                  <h4>{curso.nome}</h4>
                  <p className="rs-info">{[curso.grau && !curso.nome.toLowerCase().includes(curso.grau) && GRAU[curso.grau], curso.modalidades?.join(' · ')].filter(Boolean).join(' · ')}</p>
                  {porques.length > 0 && (
                    <div className="rs-porque">
                      <b>Por que combina</b>
                      <ul>{porques.map((p) => <li key={p}><Check size={16} aria-hidden="true" />{p}</li>)}</ul>
                    </div>
                  )}
                  {curso.aprende.length > 0 && (
                    <details className="rs-aprende">
                      <summary>O que você vai aprender <ChevronDown size={16} aria-hidden="true" /></summary>
                      <ul>{curso.aprende.map((x) => <li key={x}>{x}</li>)}</ul>
                    </details>
                  )}
                  {k < 3 && <p className="rs-experimente"><b>Pra experimentar já:</b> {a.experimente}</p>}
                  <a className="rs-ver" href={curso.url} target="_blank" rel="noopener noreferrer">
                    Ver o curso no site <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                </li>
              )
            })}
          </ol>
        </section>

        <Historias areas={resumo.areas} />

        <section className="rs-bloco" aria-labelledby="rs-tipos">
          <h3 id="rs-tipos">Seus seis jeitos de resolver</h3>
          <p className="rs-ajuda">Todo mundo tem um pouco de cada. Quanto maior a barra, mais as suas escolhas puxaram para ele. É o modelo de Holland, usado em orientação profissional.</p>
          <ol className="rs-tipos">
            {perfil.ordem.map((t, k) => (
              <li key={t} data-forte={k < 2 || undefined} style={{ '--v': Math.max(0.05, perfil.tipos[t]), '--i': k } as CSSProperties}>
                <div className="rs-tipo-linha">
                  <strong>{NOMES_TIPOS[t].nome}</strong>
                  <span className="rs-tipo-barra" aria-hidden="true"><i /></span>
                </div>
                {k < 2 && <p>{NOMES_TIPOS[t].frase}</p>}
              </li>
            ))}
          </ol>
        </section>

        {resumo.outroLado && (
          <section className="rs-bloco" aria-labelledby="rs-outro">
            <h3 id="rs-outro">Seu outro lado: {NOMES_TIPOS[resumo.outroLado.tipo].nome}</h3>
            <p className="rs-ajuda">{NOMES_TIPOS[resumo.outroLado.tipo].frase} Ele também apareceu nas suas escolhas, e combina com um caminho diferente:</p>
            <a className="rs-outro" href={resumo.outroLado.curso.url} target="_blank" rel="noopener noreferrer" style={{ '--cor': AREA_VISUAL[resumo.outroLado.curso.area].cor } as CSSProperties}>
              <span className="rs-area">{AREA_VISUAL[resumo.outroLado.curso.area].nome}</span>
              <strong>{resumo.outroLado.curso.nome}</strong>
              {resumo.outroLado.porque && <span className="rs-outro-porque">{resumo.outroLado.porque}</span>}
              <span className="rs-outro-ver">Ver o curso <ArrowUpRight size={15} aria-hidden="true" /></span>
            </a>
          </section>
        )}

        {explorar.length > 0 && (
          <section className="rs-bloco" aria-labelledby="rs-explorar">
            <h3 id="rs-explorar">Também vale conhecer</h3>
            <p className="rs-ajuda">Outros cursos das áreas que mais apareceram nas suas escolhas.</p>
            <ul className="rs-explorar">
              {explorar.map((c) => (
                <li key={c.id} style={{ '--cor': AREA_VISUAL[c.area].cor } as CSSProperties}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer">{c.nome}<ArrowUpRight size={14} aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="rs-nota">O resultado mostra afinidades, não uma sentença. Vale ler as páginas dos cursos e conversar com quem já estuda neles.</p>
        <div className="rs-acoes">
          <button type="button" className="rs-de-novo" onClick={aoRever}><RotateCcw size={18} aria-hidden="true" />Fazer de novo</button>
          <button type="button" className="rs-sair" onClick={aoSair}>Voltar ao início</button>
        </div>
      </div>
    </section>
  )
}
