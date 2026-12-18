import { EscolhaJogo, type Jogo } from './EscolhaJogo'
import { Altitude } from './Altitude'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useIsPresent, useReducedMotion } from 'motion/react'
import type { GuiaId } from '@/conversa/roteiro'
import { audio } from '@/voz/audio'
import { HqAbertura } from './abertura/HqAbertura'
import { Final } from './final/Final'
import { respostasDemo } from './final/resumo'
import { NOMES, temAbertura } from './abertura/cenas'
import { carregarArteDaEscolha, EscolhaPersonagem, type PersonagemId } from './EscolhaPersonagem'
import { IntroducaoRota } from './IntroducaoRota'
import { criarSomRota } from './som'
import { DURACAO_COBERTURA_PIXEL, TransicaoPixel } from './TransicaoPixel'
import { ContinuarPartida } from './ContinuarPartida'
import { apagarPartida, lerPartida, salvarPartida, salvarResultado, type PartidaSalva } from '@/progresso/salvo'
import type { Respostas } from './teste/diagnostico'

type Fase = 'jogos' | 'neve' | 'introducao' | 'elenco' | 'rever' | 'hq' | 'continuar'

/** Abertura dos outros personagens: em produção (a da Lia é a primeira). */
function EmProducao({ nome, aoJogarComLia, aoVoltar }: { nome: string; aoJogarComLia: () => void; aoVoltar: () => void }) {
  return (
    <main className="grid h-full place-content-center gap-3 bg-[#f4f2ed] px-8 text-center text-[#07162f]">
      <h1 className="text-[34px] font-[850] italic leading-none tracking-[-0.05em]">A história do {nome} está chegando</h1>
      <p className="text-[16px] text-[#07162fb3]">Por enquanto, a abertura pronta é a da Lia.</p>
      <button type="button" className="mt-4 min-h-[52px] rounded bg-[#0b48bc] px-6 text-[17px] font-[800] italic text-white" onClick={aoJogarComLia}>Jogar com a Lia</button>
      <button type="button" className="min-h-[44px] text-[15px] font-[650]" onClick={aoVoltar}>Escolher de novo</button>
    </main>
  )
}

export default function AberturaRota({ guia, origem, aoSair }: { guia: GuiaId; origem: DOMRect | null; aoSair: () => void }) {
  // prévia direta da HQ: ?rota&hq (Lia) ou ?rota&hq=caio / ?rota&hq=victor
  const parametros = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')
  const direto = parametros.get('hq')
  const altitude = parametros.has('rota') && parametros.has('altitude')
  // partida interrompida neste aparelho: pergunta se continua (a HQ volta pelo mapa do prédio)
  const [partida, setPartida] = useState<PartidaSalva | null>(() => (direto === null ? lerPartida() : null))
  // prévia da fatia vertical: ?rota&lab=lia (ou caio/victor) começa direto no laboratório
  const lab = parametros.get('lab')
  const [retomar, setRetomar] = useState<Respostas | null>(() => (lab !== null ? { oficina: ['prototipo'] } : null))
  const [fase, setFase] = useState<Fase>(direto !== null || lab !== null ? 'hq' : altitude ? 'neve' : partida?.respostas.oficina?.length ? 'continuar' : 'introducao')
  const [selecionado, setSelecionado] = useState<PersonagemId | null>(() => {
    const p = direto ?? lab
    return p === null ? null : p in NOMES ? (p as PersonagemId) : 'lia'
  })
  const [jogo, setJogo] = useState<Jogo | null>(altitude ? 'altitude' : null)
  const [confirmado, setConfirmado] = useState(false)
  // transição pixelada: cobre a tela, troca a fase por baixo e revela
  const [transicao, setTransicao] = useState<{ para: Fase; revelar: boolean } | null>(null)
  const transitando = transicao !== null
  const [mudo, setMudo] = useState(false)
  const [som] = useState(criarSomRota)
  const presente = useIsPresent()
  const reduzir = useReducedMotion()
  const transicaoAtual = useRef(transicao)
  transicaoAtual.current = transicao
  const fimDaTransicao = useCallback(() => {
    const t = transicaoAtual.current
    if (!t) return
    if (t.revelar) { setTransicao(null); return }
    setFase(t.para)
    if (t.para === 'hq' || t.para === 'neve') som.encerrar() // a HQ tem a própria trilha
    setTransicao({ para: t.para, revelar: true })
  }, [som])

  useEffect(() => { if (fase === 'jogos') carregarArteDaEscolha() }, [fase])
  useEffect(() => () => som.encerrar(), [som])
  useEffect(() => { if (!presente) som.encerrar() }, [presente, som])

  useEffect(() => {
    const ajustarSom = () => som.mutar(mudo || document.hidden)
    document.addEventListener('visibilitychange', ajustarSom)
    ajustarSom()
    return () => document.removeEventListener('visibilitychange', ajustarSom)
  }, [som, mudo])

  function abrirEscolha(para: 'jogos' | 'elenco' | 'neve' = 'jogos') {
    if (transitando) return
    if (reduzir) {
      if (para === 'neve') som.encerrar()
      else if (!mudo) som.iniciar()
      setFase(para)
      return
    }
    if (!mudo) {
      som.iniciar(DURACAO_COBERTURA_PIXEL / 1000)
      som.tocar('pixels')
    }
    setTransicao({ para, revelar: false })
  }

  function voltar() {
    som.encerrar()
    setFase('rever')
  }

  function alternarSom() {
    if (mudo) som.iniciar()
    som.mutar(!mudo)
    setMudo(!mudo)
  }

  function escolher(personagem: PersonagemId) {
    if (confirmado || personagem === selecionado) return
    som.tocar('selecao')
    setSelecionado(personagem)
    setConfirmado(false)
  }

  function confirmar() {
    if (!selecionado || confirmado || transitando) return
    audio.destravar() // dentro do toque: a voz da Lia e a trilha da HQ podem tocar (iPhone)
    som.tocar('reacao')
    setConfirmado(true)
    // um respiro para a confirmação aparecer, e a cena começa
    window.setTimeout(() => {
      if (reduzir) { som.encerrar(); setFase('hq'); return }
      if (!mudo) som.tocar('pixels')
      setTransicao({ para: 'hq', revelar: false })
    }, 520)
  }

  function sairDaHq() {
    setConfirmado(false)
    setSelecionado(null)
    aoSair()
  }

  // prévia do fim, sem jogar: ?rota&final=lia&perfil=saude (perfis em final/resumo.ts)
  if (parametros.has('final')) {
    const p = (parametros.get('final') || 'lia') as PersonagemId
    const pers = p in NOMES ? p : 'lia'
    return (
      <div className="relative isolate h-full overflow-hidden bg-fundo">
        <Final key={location.search} respostas={respostasDemo(parametros.get('perfil') ?? 'saude')} personagem={pers} nome={NOMES[pers]} aoRever={() => location.reload()} aoSair={aoSair} />
      </div>
    )
  }

  return (
    <div className="relative isolate h-full overflow-hidden bg-fundo">
      {fase === 'jogos' ? (
        <main className="h-full" inert={transitando}>
          <EscolhaJogo escolhido={jogo} mudo={mudo} transitando={transitando}
            selecionar={id => {
              if (!mudo) som.iniciar()
              som.tocar('selecao')
              setJogo(id)
              setSelecionado(null)
              setRetomar(null)
            }}
            avancar={() => {
              if (jogo === 'predio' && partida?.respostas.oficina?.length) {
                som.encerrar()
                setFase('continuar')
              } else if (jogo) abrirEscolha(jogo === 'altitude' ? 'neve' : 'elenco')
            }}
            voltar={voltar} som={alternarSom} />
        </main>
      ) : fase === 'neve' ? (
        <Altitude guia={guia} mudo={mudo} aoSair={silencio => {
          setMudo(silencio)
          setFase('jogos')
        }} />
      ) : fase === 'hq' ? (
        temAbertura(selecionado ?? 'lia') ? (
          <HqAbertura
            key={selecionado ?? 'lia'}
            guia={guia}
            personagem={selecionado ?? 'lia'}
            mudoInicial={mudo}
            aoSair={sairDaHq}
            retomar={retomar}
            aoProgresso={(r) => salvarPartida({ personagem: selecionado ?? 'lia', guia, respostas: r })}
            aoResultado={(r, extras) => { salvarResultado({ personagem: selecionado ?? 'lia', guia, respostas: r, sapos: extras.sapos }); apagarPartida() }}
          />
        ) : (
          <EmProducao nome={NOMES[selecionado ?? 'lia']} aoJogarComLia={() => { setSelecionado('lia') }} aoVoltar={() => { setConfirmado(false); setFase('elenco') }} />
        )
      ) : fase === 'continuar' && partida ? (
        <ContinuarPartida
          partida={partida}
          aoAltitude={() => { setJogo('altitude'); setFase('neve') }}
          aoContinuar={() => { audio.destravar(); setSelecionado(partida.personagem); setRetomar(partida.respostas); setFase('hq') }}
          aoRecomecar={() => { apagarPartida(); setPartida(null); setFase('introducao') }}
          aoSair={aoSair}
        />
      ) : fase === 'elenco' ? (
        <main className="h-full bg-[#f4f2ed]" inert={transitando}>
          <EscolhaPersonagem
            selecionado={selecionado}
            confirmado={confirmado}
            mudo={mudo}
            transitando={transitando}
            aoSelecionar={escolher}
            aoConfirmar={confirmar}
            aoVoltar={() => { if (!confirmado) setFase('jogos') }}
            aoAlternarSom={alternarSom}
          />
        </main>
      ) : (
        <div className="h-full" inert={transitando}>
          <IntroducaoRota
            guia={guia}
            origem={fase === 'introducao' ? origem : null}
            aoSair={aoSair}
            aoAvancar={() => abrirEscolha()}
            voltar={fase === 'rever'}
          />
        </div>
      )}
      {transicao && <TransicaoPixel key={`${transicao.para}-${transicao.revelar}`} revelar={transicao.revelar} aoFim={fimDaTransicao} />}
    </div>
  )
}
