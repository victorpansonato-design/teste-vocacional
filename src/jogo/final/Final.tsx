/**
 * O fim do teste: primeiro o Wrapped (cartões), depois a tela de cursos. Guarda a roupa escolhida e o
 * cartão dos Stories, gerado assim que a roupa muda, para o toque em "Compartilhar" abrir a folha do
 * sistema na hora (o iOS só permite dentro do gesto).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { criarSomAbertura, type Musica, type SomAbertura } from '../abertura/somAbertura'
import type { Respostas } from '../teste/diagnostico'
import type { Area } from '../teste/decisoes'
import type { PersonagemId } from '../EscolhaPersonagem'
import { baixarCartao, compartilharCartao, desenharCartao } from './cartaoStories'
import { urlOutfit } from './areas'
import { resumir } from './resumo'
import { CURSOS } from '../teste/cursos'
import { decisoesDa, type EdicaoId } from '../teste/edicoes'
import { ficha } from '../jogador/jogador'
import { Resultado } from './Resultado'
import { cartoesDa, Wrapped, type CartaoId } from './Wrapped'
import { ConvidarAmigo, Dupla } from './Amigo'
import { decodificar, type Convite } from './convite'
import { apagarConvite, lerConvite, primeiroNomeSalvo } from '@/progresso/salvo'

/** A música acompanha a energia dos cartões, como no Wrapped: abertura, revelação e festa. */
const MUSICA_DO_CARTAO: Record<CartaoId, Musica> = {
  predio: 'wrapped-abertura', marcantes: 'wrapped-abertura',
  jeito: 'wrapped-revelacao', cursos: 'wrapped-revelacao',
  inventario: 'wrapped-final', visual: 'wrapped-final', compartilhar: 'wrapped-final',
}

/** No /uni o resultado abre os cartões: a música já começa na revelação e não volta para a abertura. */
const musicaDo = (c: CartaoId, edicao?: EdicaoId) => (edicao === 'uni' && c === 'marcantes' ? 'wrapped-revelacao' : MUSICA_DO_CARTAO[c])

type Props = {
  respostas: Respostas
  personagem: PersonagemId
  nome: string
  /** De qual teste são as respostas (padrão: o jogo do Prédio). */
  edicao?: EdicaoId
  aoRever: () => void
  aoSair: () => void
  /** Sapinhos achados na partida (se houver). */
  sapos?: number
  /** O som da HQ (na prévia sem jogar, o Final cria o seu). */
  som?: SomAbertura
  /** Quem toca os efeitos dos cartões (padrão: o som da HQ). */
  efeito?: (e: 'toque' | 'revelar' | 'escolha') => void
  mudo?: boolean
  aoAlternarSom?: () => void
}

const AVISOS = {
  compartilhado: 'Pronto! Seu cartão foi compartilhado.',
  baixado: 'Imagem salva. Abra o Instagram, crie um story e escolha a imagem.',
  cancelado: '',
  falhou: 'Não deu para abrir o compartilhamento. Use "Salvar" e poste pelo Instagram.',
} as const

export function Final({ edicao, respostas, personagem, nome, aoRever, aoSair, som: somDaHq, efeito, mudo, aoAlternarSom, sapos }: Props) {
  const [somProprio] = useState(() => (somDaHq ? null : criarSomAbertura()))
  const som = somDaHq ?? somProprio!
  const [mudoProprio, setMudoProprio] = useState(false)
  const silencio = somDaHq ? !!mudo : mudoProprio
  const cartaoAtual = useRef<CartaoId>(cartoesDa(edicao)[0])
  const resumo = useMemo(() => resumir(respostas, CURSOS, decisoesDa(edicao)), [respostas, edicao])
  const itens = useMemo(() => (edicao === 'uni' ? undefined : ficha(respostas).itens), [respostas, edicao])
  const [area, setArea] = useState<Area>(resumo.area)
  const [fase, setFase] = useState<'wrapped' | 'cursos'>('wrapped')
  const [cartao, setCartao] = useState<{ url: string; blob: Blob } | null>(null)
  const [aviso, setAviso] = useState('')

  // "jogue e compare comigo": o meu convite (QR/link) e, se cheguei por convite, a dupla com quem chamou
  const eu = useMemo<Convite>(() => ({ nome: primeiroNomeSalvo() ?? nome, personagem, respostas, edicao }), [nome, personagem, respostas, edicao])
  const [doAmigo, setDoAmigo] = useState(() => { const c = lerConvite(); return c ? decodificar(c.codigo) : null })
  const [amigoAberto, setAmigoAberto] = useState<'convidar' | 'dupla' | null>(null)
  const [duplaVista, setDuplaVista] = useState(false)
  const abrirAmigo = () => setAmigoAberto(doAmigo ? 'dupla' : 'convidar')
  const amigo = amigoAberto === 'convidar' ? <ConvidarAmigo convite={eu} aoFechar={() => setAmigoAberto(null)} />
    : amigoAberto === 'dupla' && doAmigo ? (
      <Dupla
        eu={eu}
        amigo={doAmigo}
        aoFechar={() => setAmigoAberto(null)}
        aoOutro={() => { apagarConvite(); setDoAmigo(null); setAmigoAberto('convidar') }}
      />
    ) : null

  // música: baixa já, troca por cartão, fica baixinha na tela de cursos e sai quando o Final sai
  useEffect(() => {
    som.precarregarMusicas()
    return () => { som.musica(null); if (somProprio) som.encerrar() }
  }, [som, somProprio])
  useEffect(() => { if (somProprio) som.mutar(mudoProprio) }, [som, somProprio, mudoProprio])
  useEffect(() => { som.nivelMusica(fase === 'cursos' ? 0.35 : 1) }, [som, fase])
  const aoCartao = useCallback((c: CartaoId) => { cartaoAtual.current = c; void som.musica(musicaDo(c, edicao)) }, [som, edicao])
  const aoToque = useCallback(() => { void som.musica(musicaDo(cartaoAtual.current, edicao)) }, [som, edicao])

  // as roupas que dá para experimentar já vêm baixando enquanto os primeiros cartões passam
  useEffect(() => { for (const a of resumo.areas) new Image().src = urlOutfit(personagem, a) }, [resumo, personagem])

  useEffect(() => {
    let vivo = true
    let url = ''
    setCartao(null)
    void desenharCartao(resumo, personagem, area, nome, edicao === 'uni' ? '/uni' : '').then((blob) => {
      if (!vivo || !blob) return
      url = URL.createObjectURL(blob)
      setCartao({ url, blob })
    })
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [resumo, personagem, area, nome, edicao])

  const compartilhar = () => {
    if (!cartao) return
    void compartilharCartao(cartao.blob).then((r) => setAviso(AVISOS[r]))
  }
  const baixar = () => { if (cartao) { baixarCartao(cartao.blob); setAviso(AVISOS.baixado) } }

  return (
    <>
      {fase === 'wrapped' ? (
    <Wrapped
      resumo={resumo}
      personagem={personagem}
      nome={nome}
      area={area}
      aoTrocarArea={setArea}
      cartao={cartao}
      aoCompartilhar={compartilhar}
      aoBaixar={baixar}
      aviso={aviso}
      aoCursos={() => { setAviso(''); setFase('cursos'); if (doAmigo && !duplaVista) { setDuplaVista(true); setAmigoAberto('dupla') } }}
      aoSom={(e) => (efeito ?? som.tocar)(e)}
      aoCartao={aoCartao}
      edicao={edicao}
      itens={itens}
      sapos={sapos}
      aoToque={aoToque}
      mudo={silencio}
      aoAlternarSom={somDaHq ? aoAlternarSom : () => setMudoProprio((m) => !m)}
      amigo={doAmigo?.nome ?? null}
      aoAmigo={abrirAmigo}
    />
  ) : (
    <Resultado
      resumo={resumo}
      personagem={personagem}
      nome={nome}
      area={area}
      aoRewrapped={() => { setAviso(''); setFase('wrapped') }}
      aoCompartilhar={compartilhar}
      aviso={aviso}
      aoRever={aoRever}
      aoSair={aoSair}
      amigo={doAmigo?.nome ?? null}
      aoAmigo={abrirAmigo}
    />
      )}
      {amigo}
    </>
  )
}
