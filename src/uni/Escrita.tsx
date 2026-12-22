/**
 * A frase escrita aos poucos, para a pessoa ler antes de as imagens chegarem. O texto inteiro já ocupa o
 * seu lugar (o que falta fica invisível), então nada muda de linha enquanto ele aparece.
 */
import { useEffect, useRef, useState } from 'react'
import { somUni } from './som'

const POR_LETRA = 21 // ms: uma pergunta inteira leva menos de um segundo

type Props = { texto: string; /** Já lida (voltando) ou sem animação: aparece inteira. */ pronta?: boolean; atraso?: number; aoTerminar?: () => void }

export function Escrita({ texto, pronta = false, atraso = 0, aoTerminar }: Props) {
  const [n, setN] = useState(pronta ? texto.length : 0)
  const fim = useRef(aoTerminar)
  fim.current = aoTerminar
  useEffect(() => {
    if (pronta) return
    let quadro = 0
    let antes = 0
    const t0 = performance.now() + atraso
    // pelo relógio, não por quadro: num celular lento a frase leva o mesmo tempo
    const passo = (agora: number) => {
      const k = Math.min(texto.length, Math.max(0, Math.ceil((agora - t0) / POR_LETRA)))
      if (k !== antes) {
        if (Math.floor(k / 3) !== Math.floor(antes / 3)) somUni.tecla()
        antes = k
        setN(k)
      }
      if (k < texto.length) quadro = requestAnimationFrame(passo)
      else fim.current?.()
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [texto, pronta, atraso])
  return (
    <span className="uni-escrita">
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true">{texto.slice(0, n)}<i>{texto.slice(n)}</i></span>
    </span>
  )
}
