/**
 * Partida interrompida: o personagem escolhido, as salas que já acenderam e para onde a história volta.
 * Mesma identidade da HQ: papel, marinho, cobalto, Inter itálico pesado e quadro de HQ.
 */
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import type { PartidaSalva } from '@/progresso/salvo'
import { NOMES } from './abertura/cenas'
import { DECISOES } from './teste/decisoes'

type Props = { partida: PartidaSalva; aoContinuar: () => void; aoRecomecar: () => void; aoAltitude: () => void; aoSair: () => void }

export function ContinuarPartida({ partida, aoContinuar, aoRecomecar, aoAltitude, aoSair }: Props) {
  const salas = DECISOES.slice(0, 8)
  const feitas = salas.filter((d) => partida.respostas[d.id]?.length).length
  const proxima = salas.find((d) => !partida.respostas[d.id]?.length) ?? DECISOES[8]
  const nome = NOMES[partida.personagem]
  return (
    <main className="relative flex h-full flex-col overflow-hidden bg-[#f4f2ed] text-[#07162f]">
      <button
        type="button"
        onClick={aoSair}
        className="absolute top-[calc(env(safe-area-inset-top)+10px)] left-3 z-10 flex h-10 items-center gap-1 rounded-full px-3 text-[14px] font-[700] text-[#07162fcc]"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar
      </button>

      <figure className="relative mx-5 mt-[calc(env(safe-area-inset-top)+58px)] min-h-0 flex-1 -rotate-[1.2deg] overflow-hidden border-[3px] border-[#07162f] bg-[#07162f] shadow-[6px_7px_0_#07162f40]">
        <img src={`/jogo/abertura/${partida.personagem}/close.webp`} alt={`${nome} esperando para continuar.`} className="h-full w-full object-cover object-[50%_30%]" />
        <figcaption className="absolute bottom-3 left-3 bg-[#07162f] px-2.5 py-1 text-[13px] font-[850] italic text-white">{nome} te esperou</figcaption>
      </figure>

      <section className="px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <p className="text-[13px] font-[800] uppercase tracking-[0.08em] text-[#07162fa6]">Partida salva</p>
        <h1 className="mt-1 text-[clamp(30px,9vw,40px)] font-[850] italic leading-[0.95] tracking-[-0.05em]">Bora continuar?</h1>
        <p className="mt-2 text-[16px] font-[600] leading-snug">
          {feitas} de {salas.length} salas acesas. Próxima parada: {proxima.nomeSala}.
        </p>
        <ol className="mt-3 flex gap-1.5" aria-hidden="true">
          {salas.map((d) => (
            <li key={d.id} className={`h-2 flex-1 ${partida.respostas[d.id]?.length ? 'bg-[#ffd23f] shadow-[0_0_8px_#ffd23f]' : 'bg-[#07162f1f]'}`} />
          ))}
        </ol>
        <div className="mt-5 grid gap-2">
          <button
            type="button"
            onClick={aoContinuar}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded bg-[#07162f] text-[18px] font-[850] italic text-white shadow-[0_4px_0_#1249da] active:translate-y-[2px] active:shadow-[0_2px_0_#1249da]"
          >
            Continuar de onde parei <ArrowRight className="size-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={aoRecomecar} className="flex min-h-[48px] items-center justify-center gap-2 text-[15px] font-[700] text-[#07162fcc]">
            <RotateCcw className="size-4" aria-hidden="true" /> Começar a partida de novo
          </button>
          <button type="button" onClick={aoAltitude} className="min-h-11 text-[15px] font-bold text-[#1249da]">
            Jogar Altitude sem perder a HQ
          </button>
        </div>
      </section>
    </main>
  )
}
