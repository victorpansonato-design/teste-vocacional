/**
 * O fim do teste: primeiro o Wrapped (cartões), depois a tela de cursos. Guarda a roupa escolhida e o
 * cartão dos Stories, gerado assim que a roupa muda, para o toque em "Compartilhar" abrir a folha do
 * sistema na hora (o iOS só permite dentro do gesto).
 */
import { useEffect, useMemo, useState } from 'react'
import type { Respostas } from '../teste/diagnostico'
import type { Area } from '../teste/decisoes'
import type { PersonagemId } from '../EscolhaPersonagem'
import { baixarCartao, compartilharCartao, desenharCartao } from './cartaoStories'
import { urlOutfit } from './areas'
import { resumir } from './resumo'
import { Resultado } from './Resultado'
import { Wrapped } from './Wrapped'

type Props = {
  respostas: Respostas
  personagem: PersonagemId
  nome: string
  aoRever: () => void
  aoSair: () => void
  aoSom?: (efeito: 'toque' | 'revelar' | 'escolha') => void
}

const AVISOS = {
  compartilhado: 'Pronto! Seu cartão foi compartilhado.',
  baixado: 'Imagem salva. Abra o Instagram, crie um story e escolha a imagem.',
  cancelado: '',
  falhou: 'Não deu para abrir o compartilhamento. Use "Salvar" e poste pelo Instagram.',
} as const

export function Final({ respostas, personagem, nome, aoRever, aoSair, aoSom }: Props) {
  const resumo = useMemo(() => resumir(respostas), [respostas])
  const [area, setArea] = useState<Area>(resumo.area)
  const [fase, setFase] = useState<'wrapped' | 'cursos'>('wrapped')
  const [cartao, setCartao] = useState<{ url: string; blob: Blob } | null>(null)
  const [aviso, setAviso] = useState('')

  // as roupas que dá para experimentar já vêm baixando enquanto os primeiros cartões passam
  useEffect(() => { for (const a of resumo.areas) new Image().src = urlOutfit(personagem, a) }, [resumo, personagem])

  useEffect(() => {
    let vivo = true
    let url = ''
    setCartao(null)
    void desenharCartao(resumo, personagem, area, nome).then((blob) => {
      if (!vivo || !blob) return
      url = URL.createObjectURL(blob)
      setCartao({ url, blob })
    })
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [resumo, personagem, area, nome])

  const compartilhar = () => {
    if (!cartao) return
    void compartilharCartao(cartao.blob).then((r) => setAviso(AVISOS[r]))
  }
  const baixar = () => { if (cartao) { baixarCartao(cartao.blob); setAviso(AVISOS.baixado) } }

  return fase === 'wrapped' ? (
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
      aoCursos={() => { setAviso(''); setFase('cursos') }}
      aoSom={aoSom}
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
    />
  )
}
