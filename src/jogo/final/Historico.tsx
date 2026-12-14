/**
 * Seus resultados: cada partida terminada neste aparelho vira um card (data e hora, personagem vestido,
 * jeito de resolver e o curso que mais combinou). Tocar abre os stories daquele resultado.
 */
import { useMemo, useState, type CSSProperties } from 'react'
import { ArrowLeft, ChevronRight, Gamepad2 } from 'lucide-react'
import type { ResultadoSalvo } from '@/progresso/salvo'
import { NOMES } from '../abertura/cenas'
import { NOMES_TIPOS } from '../teste/diagnostico'
import { AREA_VISUAL, urlOutfit, versao } from './areas'
import { Final } from './Final'
import { resumir } from './resumo'
import './historico.css'

type Props = { resultados: ResultadoSalvo[]; aoVoltar: () => void; aoJogar: () => void }

const DATA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
const HORA = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

function quando(iso: string) {
  const d = new Date(iso)
  const hoje = new Date()
  const ontem = new Date(hoje.getTime() - 864e5)
  const mesmoDia = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  const dia = mesmoDia(d, hoje) ? 'Hoje' : mesmoDia(d, ontem) ? 'Ontem' : DATA.format(d).replace('.', '')
  return `${dia} · ${HORA.format(d)}`
}

export function Historico({ resultados, aoVoltar, aoJogar }: Props) {
  const [aberto, setAberto] = useState<ResultadoSalvo | null>(null)
  const itens = useMemo(() => resultados.map((r) => ({ r, resumo: resumir(r.respostas) })), [resultados])

  if (aberto) {
    return (
      <div className="relative isolate h-full overflow-hidden">
        <Final respostas={aberto.respostas} personagem={aberto.personagem} nome={NOMES[aberto.personagem]} sapos={aberto.sapos} aoRever={aoJogar} aoSair={() => setAberto(null)} />
      </div>
    )
  }

  return (
    <main className="hi">
      <header className="hi-topo">
        <button type="button" className="hi-voltar" onClick={aoVoltar}><ArrowLeft size={18} aria-hidden="true" /> Voltar</button>
      </header>
      <p className="hi-sobre">Salvos neste aparelho</p>
      <h1 className="hi-titulo">Seus resultados</h1>
      <ol className="hi-lista">
        {itens.map(({ r, resumo }, k) => {
          const vis = AREA_VISUAL[resumo.area]
          const nome = NOMES[r.personagem]
          const titulo = resumo.perfil.equilibrado ? 'Muitas portas abertas' : NOMES_TIPOS[resumo.perfil.ordem[0]].nome
          return (
            <li key={r.id} style={{ '--cor': vis.cor, '--tinta': vis.tinta, '--i': k } as CSSProperties}>
              <button type="button" className="hi-card" onClick={() => setAberto(r)} aria-label={`Abrir o resultado de ${quando(r.em)}: ${titulo}`}>
                <span className="hi-foto" aria-hidden="true">
                  <img src={urlOutfit(r.personagem, resumo.area)} alt="" loading="lazy" />
                </span>
                <span className="hi-texto">
                  <span className="hi-quando">{quando(r.em)}{k === 0 ? <b>Mais recente</b> : null}</span>
                  <strong>{titulo}</strong>
                  <span className="hi-curso">1º {resumo.sugestoes[0]?.curso.nome}</span>
                  <span className="hi-versao">{nome}, {versao(resumo.area, r.personagem)}</span>
                </span>
                <ChevronRight className="hi-seta" size={22} aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ol>
      <button type="button" className="hi-jogar" onClick={aoJogar}><Gamepad2 size={19} aria-hidden="true" /> Jogar de novo</button>
    </main>
  )
}
