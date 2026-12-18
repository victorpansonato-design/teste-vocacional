import { useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ChevronRight, Gamepad2 } from 'lucide-react'
import lia from '../../prototipos/neve/texturas/lia.webp'
import { lerHistorico, type EntradaHistorico } from '@/progresso/altitude'
import { cadastroCompleto } from '@/progresso/salvo'
import { Altitude } from './Altitude'
import { CadastroResultado } from './CadastroResultado'
import { NOMES } from './abertura/cenas'
import { Final } from './final/Final'
import { AREA_VISUAL, urlOutfit, versao } from './final/areas'
import { resumir } from './final/resumo'
import { NOMES_TIPOS } from './teste/diagnostico'
import './final/historico.css'

const data = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

function quando(em: string) {
  const d = new Date(em)
  const hoje = new Date()
  const ontem = new Date(hoje.getTime() - 864e5)
  const dia =
    d.toDateString() === hoje.toDateString()
      ? 'Hoje'
      : d.toDateString() === ontem.toDateString()
        ? 'Ontem'
        : data.format(d).replace('.', '')
  return `${dia} · ${hora.format(d)}`
}

function cartao(item: EntradaHistorico, liberado: boolean) {
  if (item.jogo === 'altitude') {
    const { coroas } = item.resultado
    return {
      titulo: 'Rota Radical',
      foto: lia,
      cor: '#1249da',
      detalhe: item.resultado.somenteEscolhas
        ? 'Altitude · Só escolhas'
        : `Altitude · ${coroas} ${coroas === 1 ? 'coroa' : 'coroas'}`,
      legenda: liberado ? 'Snowboard com a Lia' : 'Desbloqueie seus interesses',
    }
  }
  const { personagem, respostas } = item.resultado
  const nome = NOMES[personagem]
  if (!liberado)
    return {
      titulo: 'O Prédio',
      foto: `/jogo/abertura/${personagem}/close.webp`,
      cor: '#07162f',
      detalhe: nome,
      legenda: 'Desbloqueie seus interesses',
    }
  const { perfil, area, sugestoes } = resumir(respostas)
  return {
    titulo: perfil.equilibrado ? 'Muitas portas abertas' : NOMES_TIPOS[perfil.ordem[0]].nome,
    foto: urlOutfit(personagem, area),
    cor: AREA_VISUAL[area].cor,
    detalhe: `1º ${sugestoes[0]?.curso.nome}`,
    legenda: `${nome}, ${versao(area, personagem)}`,
  }
}

type Props = { aoVoltar: () => void; aoJogar: () => void }

export default function HistoricoJogos({ aoVoltar, aoJogar }: Props) {
  const [aberto, setAberto] = useState<EntradaHistorico | null>(null)
  const [mudo, setMudo] = useState(false)
  const [liberouHq, setLiberouHq] = useState(false)
  const focarAoVoltar = useRef<string | null>(null)
  const liberado = liberouHq || cadastroCompleto()
  const fechar = () => setAberto(null)
  if (aberto?.jogo === 'altitude') {
    return (
      <Altitude
        guia={aberto.guia}
        mudo={mudo}
        resultado={aberto.resultado}
        aoSair={(silencio) => {
          setMudo(silencio)
          fechar()
        }}
      />
    )
  }
  if (aberto) {
    if (!liberado)
      return (
        <CadastroResultado
          aoFechar={(ok) => {
            if (ok) setLiberouHq(true)
            else fechar()
          }}
        />
      )
    const { respostas, personagem, sapos } = aberto.resultado
    return (
      <div className="relative isolate h-full overflow-hidden">
        <Final
          respostas={respostas}
          personagem={personagem}
          nome={NOMES[personagem]}
          sapos={sapos}
          aoRever={aoJogar}
          aoSair={fechar}
        />
      </div>
    )
  }

  return (
    <main className="hi">
      <header className="hi-topo">
        <button type="button" className="hi-voltar" onClick={aoVoltar}>
          <ArrowLeft size={18} aria-hidden="true" /> Voltar
        </button>
      </header>
      <p className="hi-sobre">Salvos neste aparelho</p>
      <h1 className="hi-titulo">Seus resultados</h1>
      <ol className="hi-lista">
        {lerHistorico().map((item, i) => {
          const c = cartao(item, liberado)
          const momento = quando(item.resultado.em)
          return (
            <li key={item.resultado.id} style={{ '--cor': c.cor, '--i': i } as CSSProperties}>
              <button
                type="button"
                className="hi-card"
                ref={(botao) => {
                  if (botao && focarAoVoltar.current === item.resultado.id) {
                    focarAoVoltar.current = null
                    botao.focus({ preventScroll: true })
                  }
                }}
                onClick={() => {
                  if (item.jogo === 'altitude') focarAoVoltar.current = item.resultado.id
                  setAberto(item)
                }}
                aria-label={`Abrir o resultado de ${momento}: ${c.titulo}, ${c.detalhe}`}
              >
                <span className="hi-foto" aria-hidden="true">
                  <img src={c.foto} alt="" loading="lazy" />
                </span>
                <span className="hi-texto">
                  <span className="hi-quando">
                    {momento}
                    {i === 0 && <b>Mais recente</b>}
                  </span>
                  <strong>{c.titulo}</strong>
                  <span className="hi-curso">{c.detalhe}</span>
                  <span className="hi-versao">{c.legenda}</span>
                </span>
                <ChevronRight className="hi-seta" size={22} aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ol>
      <button type="button" className="hi-jogar" onClick={aoJogar}>
        <Gamepad2 size={19} aria-hidden="true" /> Jogar de novo
      </button>
    </main>
  )
}
