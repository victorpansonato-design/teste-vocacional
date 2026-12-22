/**
 * Uma pergunta: a frase é escrita primeiro, para dar tempo de ler, e só então chegam as fotos. O primeiro
 * toque escolhe (a mesma moldura da seleção de personagem) e o segundo, na mesma foto, confirma. Na troca,
 * nada some do nada: a foto escolhida voa para a tira do topo, as outras saem pelos lados e as próximas
 * entram pelo mesmo caminho.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { animate, usePresence, useReducedMotion } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'
import type { Opcao } from '@/jogo/teste/decisoes'
import { Escrita } from './Escrita'
import type { Pergunta as TipoPergunta } from './perguntas'
import { somUni } from './som'

const SAIR = [0.5, 0, 0.75, 0.2] as const
const VOAR = [0.5, 0, 0.15, 1] as const

/** Onde a foto escolhida pousa: a vaga desta pergunta na tira do topo. */
const vagaDa = (indice: number) => document.querySelector(`[data-vaga="${indice}"]`)?.getBoundingClientRect()

type Props = {
  pergunta: TipoPergunta
  indice: number
  escolhidas: string[]
  /** 1 avançando, -1 voltando: decide de que lado cada coisa entra e sai. */
  sentido: 1 | -1
  /** Espera antes de entrar (a primeira espera o personagem pousar). */
  atraso?: number
  travada: boolean
  aoEscolher: (id: string) => void
  aoConfirmar: () => void
}

export function Pergunta({ pergunta, indice, escolhidas, sentido, atraso = 0, travada, aoEscolher, aoConfirmar }: Props) {
  const [presente, remover] = usePresence()
  const reduzir = useReducedMotion()
  const raiz = useRef<HTMLElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const varias = (pergunta.escolhas ?? 1) > 1
  // voltando, a frase já foi lida: aparece inteira e as fotos entram junto
  const [lida] = useState(sentido === -1 || !!reduzir)
  const [escrita, setEscrita] = useState(lida)
  const entrou = useRef(false)
  // no momento da saída valem os valores mais novos, não os da montagem
  const agora = useRef({ sentido, escolhidas })
  agora.current = { sentido, escolhidas }

  const pecas = () => [...(raiz.current?.querySelectorAll<HTMLElement>('[data-peca]') ?? [])]
  const longe = () => Math.min((raiz.current?.clientWidth ?? 400) * 1.15, 620)

  // chegada da frase
  useLayoutEffect(() => {
    if (!lida) return
    const a = reduzir
      ? animate(raiz.current!, { opacity: [0, 1] }, { duration: 0.25 })
      : animate(titulo.current!, { x: [-70, 0], opacity: [0, 1] }, { type: 'spring', bounce: 0.12, duration: 0.7, delay: 0.1 })
    return () => a.stop()
    // só na montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // frase escrita: cada foto vem do seu lado, uma logo depois da outra
  useLayoutEffect(() => {
    if (!escrita || entrou.current) return
    entrou.current = true
    if (reduzir) return
    const inicio = 0.1
    somUni.tocar('fotos', { atraso: inicio })
    const anims = pecas().map((el, k) => {
      const lado = (k % 2 ? 1 : -1) * agora.current.sentido
      const espera = inicio + k * 0.05
      return animate(el, { x: [lado * longe(), 0], rotate: [lado * 7, 0], opacity: [0, 1] }, {
        type: 'spring', bounce: 0.16, duration: 0.85, delay: espera, opacity: { duration: 0.2, delay: espera },
      })
    })
    return () => anims.forEach((a) => a.stop())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escrita])

  useEffect(() => { titulo.current?.focus({ preventScroll: true }) }, [])

  // saída
  useEffect(() => {
    if (presente) return
    const { sentido: s, escolhidas: ids } = agora.current
    if (reduzir) { void animate(raiz.current!, { opacity: 0 }, { duration: 0.2 }).then(remover); return }
    const vaga = s === 1 ? vagaDa(indice) : undefined
    const anims = [
      animate(titulo.current!, { x: -70 * s, opacity: 0 }, { duration: 0.32, ease: SAIR }),
      ...(entrou.current ? pecas() : []).map((el, k) => {
        const lado = (k % 2 ? 1 : -1) * s
        if (vaga && ids.includes(el.dataset.peca!)) {
          const r = el.getBoundingClientRect()
          el.style.zIndex = '5'
          return animate(el, {
            x: vaga.left + vaga.width / 2 - (r.left + r.width / 2),
            y: vaga.top + vaga.height / 2 - (r.top + r.height / 2),
            scale: Math.max(vaga.width / r.width, vaga.height / r.height),
            opacity: [1, 1, 0],
          }, { duration: 0.62, ease: VOAR, opacity: { duration: 0.62, times: [0, 0.86, 1] } })
        }
        return animate(el, { x: lado * longe(), rotate: lado * 7, opacity: [1, 1, 0] }, { duration: 0.46, ease: SAIR, delay: k * 0.02, opacity: { duration: 0.46, delay: k * 0.02, times: [0, 0.7, 1] } })
      }),
      ...(raiz.current?.querySelector('.uni-rodape') ? [animate(raiz.current.querySelector('.uni-rodape')!, { opacity: 0, y: 20 }, { duration: 0.25 })] : []),
    ]
    void Promise.all(anims).then(remover)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presente])

  return (
    <section ref={raiz} className="uni-pergunta" data-fotos={pergunta.opcoes.length} data-faixas={pergunta.faixas} data-escrita={escrita || undefined} inert={!presente} aria-labelledby={`uni-${pergunta.id}`}>
      <header>
        <h1 ref={titulo} id={`uni-${pergunta.id}`} tabIndex={-1}>
          <Escrita texto={pergunta.titulo} pronta={lida} atraso={atraso * 1000} aoTerminar={() => setEscrita(true)} />
          {varias && <small>Escolha uma ou duas.</small>}
        </h1>
      </header>
      <div className="uni-grade" role="group" aria-labelledby={`uni-${pergunta.id}`} data-com-escolha={escolhidas.length > 0}>
        {pergunta.opcoes.map((o) => (
          <Quadro
            key={o.id}
            opcao={o}
            selecionada={escolhidas.includes(o.id)}
            inteiro={!!pergunta.faixas}
            confirma={!varias}
            travada={travada}
            aoEscolher={() => aoEscolher(o.id)}
          />
        ))}
      </div>
      {varias && (
        <div className="uni-rodape">
          {escolhidas.length > 0 && (
            <button type="button" className="escolha-hq-comecar" aria-disabled={travada} onClick={aoConfirmar}>
              Ver meu resultado <ArrowRight size={22} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  )
}

/** Rótulo comprido no quadro estreito vira duas linhas parecidas, e a tarja abraça a mais longa. */
function emLinhas(texto: string) {
  if (texto.length <= 16) return [texto]
  const cortes = [...texto.matchAll(/ /g)].map((m) => m.index)
  const meio = cortes.sort((a, b) => Math.abs(a - texto.length / 2) - Math.abs(b - texto.length / 2))[0]
  return meio === undefined ? [texto] : [texto.slice(0, meio), texto.slice(meio + 1)]
}

type PropsQuadro = {
  opcao: Opcao
  /** Quadro largo: o rótulo fica numa linha só. */
  inteiro: boolean
  selecionada: boolean
  /** O segundo toque na mesma foto confirma (sem isso, ele desmarca). */
  confirma: boolean
  travada: boolean
  aoEscolher: () => void
}

function Quadro({ opcao, inteiro, selecionada, confirma, travada, aoEscolher }: PropsQuadro) {
  const [pronta, setPronta] = useState(false)
  const verbo = useMemo(() => (window.matchMedia('(pointer: coarse)').matches ? 'Toque' : 'Clique'), [])
  const linhas = inteiro ? [opcao.rotulo] : emLinhas(opcao.rotulo)
  const confirmada = selecionada && confirma && travada
  return (
    <div className="uni-peca" data-peca={opcao.id}>
      <div className="escolha-hq-quadro" data-selecionado={selecionada} data-confirmado={confirmada || undefined}>
        <div className="uni-camada" aria-hidden="true">
          <span className="escolha-hq-contorno" />
          <span className="escolha-hq-filete" />
          <span className="escolha-hq-retrato">
            <img src={opcao.foto} alt="" draggable={false} data-pronta={pronta} onLoad={() => setPronta(true)} ref={(el) => { if (el?.complete && el.naturalWidth) setPronta(true) }} />
            <span className="escolha-hq-sombra" />
            <span className="uni-rotulo" data-convite={(selecionada && confirma && !confirmada) || undefined}>
              <b>{linhas.map((l) => <span key={l}>{l}</span>)}</b>
              {confirma && <em>{verbo} pra confirmar</em>}
            </span>
          </span>
          {selecionada && <span className="escolha-hq-reflexo" />}
          {selecionada && (!confirma || confirmada) && <Check className="jogo-check" />}
        </div>
        <button
          type="button"
          aria-label={selecionada && confirma ? `${opcao.rotulo}. ${verbo} de novo para confirmar` : opcao.rotulo}
          aria-pressed={selecionada}
          aria-disabled={travada}
          onClick={aoEscolher}
        />
      </div>
    </div>
  )
}
