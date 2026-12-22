import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { Orbe } from '@/components/orbe/Orbe'
import { GUIAS, type GuiaId } from '@/conversa/roteiro'
import { extrairNome } from '@/conversa/entender'
import { cn } from '@/lib/utils'
import { useViewport } from '@/lib/viewport'
import { audio } from '@/voz/audio'
import { saudar, TEXTO_SAUDACAO } from './saudacao'
import logo from '@/assets/logo-grupo-anchieta.png'

const entrar = (i: number) => ({
  initial: { opacity: 0.001, y: 14 }, // 0.001: rasteriza já no 1º quadro (ver Conversa)
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: 0.08 + i * 0.07, ease: [0.22, 1, 0.36, 1] as const },
})

type Props = {
  guiaInicial: GuiaId
  /** Nome já salvo neste aparelho (volta preenchido). */
  nomeInicial?: string
  aoComecar: (guia: GuiaId, nome: { primeiro: string; completo: string }, orbe: DOMRect | null) => void
  /** Há resultados de partidas anteriores neste aparelho. */
  aoResultados?: () => void
  /** Onde estava o orbe na tela anterior: o orbe principal nasce ali e desliza até o lugar dele. */
  origem?: DOMRect | null
  /** Vindo da vinheta: o guia principal nasce como uma bolinha e cresce até o tamanho normal. */
  nascer?: boolean
  dica?: string
}

export function BoasVindas({ guiaInicial, nomeInicial = '', aoComecar, aoResultados, origem, nascer, dica = 'É o nome que vai na sua carteirinha de jogador.' }: Props) {
  const presente = useIsPresent()
  const [guia, setGuia] = useState<GuiaId>(guiaInicial)
  // o nome completo é a única coisa pedida antes do jogo (o contato fica para o fim)
  const [nome, setNome] = useState(nomeInicial)
  const [tentou, setTentou] = useState(false)
  const lido = extrairNome(nome)
  const problema = !lido ? 'Escreve seu nome pra gente começar.' : !lido.temSobrenome ? 'Coloca o sobrenome também.' : null
  const comecar = () => {
    if (problema || !lido) { setTentou(true); document.getElementById('bv-nome')?.focus(); return }
    audio.parar() // a saudação não atravessa para o jogo
    aoComecar(guia, { primeiro: lido.primeiro, completo: lido.completo }, document.querySelector('[data-orbe-principal]')?.getBoundingClientRect() ?? null)
  }
  // tela baixa (iPhone SE, Android pequeno, barra do navegador grande): tudo mais justo para o guia caber
  const compacto = useViewport().altura < 700

  return (
    <main className={cn('mx-auto flex h-full max-w-[480px] flex-col px-5', compacto ? 'pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+12px)]' : 'pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+20px)]')}>
      <motion.header initial={{ opacity: 0.001 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="flex items-center justify-between">
        <img src={logo} alt="Grupo Anchieta" className={cn('w-auto', compacto ? 'h-8' : 'h-10')} />
      </motion.header>

      <motion.h1 {...entrar(1)} className={cn('leading-none font-extrabold tracking-[-0.035em] whitespace-nowrap', compacto ? 'mt-3 text-[clamp(28px,8.6vw,34px)]' : 'mt-[clamp(20px,5vh,44px)] text-[clamp(30px,9.4vw,40px)]')}>
        Teste Vocacional
      </motion.h1>

      {/* escolha do guia: carrossel no estilo da escolha de voz do ChatGPT, ocupa todo o meio da tela */}
      <section className={cn('-mx-5 flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-visible pb-2', compacto ? 'pt-3' : 'pt-6')}>
        <motion.h2 {...entrar(3)} className="px-5 text-[15px] font-semibold">
          Quem vai te guiar?
        </motion.h2>
        <motion.div {...(origem || nascer ? {} : entrar(4))} className="relative min-h-0 flex-1">
          <EscolhaGuia guia={guia} aoEscolher={setGuia} origem={origem ?? null} nascer={!!nascer} esconderPrincipal={!presente} ativo={presente} />
        </motion.div>
      </section>

      <div className="flex flex-col">

        <motion.form {...entrar(5)} noValidate onSubmit={(e) => { e.preventDefault(); comecar() }} className="flex flex-col">
          <label htmlFor="bv-nome" className={cn('text-[15px] font-semibold', compacto ? 'mb-2' : 'mb-3')}>
            Qual é o seu nome completo?
          </label>
          <input
            id="bv-nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome e sobrenome"
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="go"
            aria-invalid={tentou && !!problema}
            aria-describedby="bv-nome-dica"
            className="h-[52px] w-full rounded-2xl border border-white/10 bg-superficie px-4 text-[17px] text-tinta outline-none placeholder:text-tinta-3 focus:border-white/35"
          />
          <p id="bv-nome-dica" className={cn('px-1 leading-snug', compacto ? 'mt-1.5 min-h-[1.4em] text-[12px]' : 'mt-2 min-h-[1.4em] text-[13px]', tentou && problema ? 'text-[#ff8a8a]' : 'text-tinta-3')}>
            {tentou && problema ? problema : dica}
          </p>

          <div className={cn('flex flex-col', compacto ? 'mt-2 gap-2' : 'mt-4 gap-3')}>
            <button
              type="submit"
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-marca text-[17px] font-semibold text-white transition-[transform,background-color,opacity] duration-150 active:scale-[0.98] active:bg-marca-escuro"
              style={{ opacity: problema ? 0.7 : 1 }}
            >
              Começar <ArrowRight className="size-[19px]" strokeWidth={2.4} aria-hidden />
            </button>
            {aoResultados && (
              <button type="button" onClick={aoResultados} className="h-10 text-[14px] font-medium text-tinta-2 active:text-tinta">
                Ver meus resultados
              </button>
            )}
          </div>
        </motion.form>
      </div>
    </main>
  )
}

function EscolhaGuia({ guia, aoEscolher, origem, nascer, esconderPrincipal, ativo }: { guia: GuiaId; aoEscolher: (g: GuiaId) => void; origem: DOMRect | null; nascer: boolean; esconderPrincipal: boolean; ativo: boolean }) {
  const ids = Object.keys(GUIAS) as GuiaId[]
  const sel = ids.indexOf(guia)
  const palco = useRef<HTMLDivElement>(null)
  const [dim, setDim] = useState<{ w: number; h: number; x: number; y: number } | null>(null)
  const [pulso, setPulso] = useState(0)
  // o guia se apresenta (voz gravada) ao abrir a tela, ao ser escolhido e ao tocar nele
  const [vez, setVez] = useState(0)
  const [falando, setFalando] = useState(false)
  useEffect(() => {
    if (!ativo) return
    let vivo = true
    const t = window.setTimeout(() => {
      void saudar(guia, () => vivo).then(() => { if (vivo) setFalando(false) })
      // o orbe só "fala" se o áudio estiver liberado (sem toque prévio, o navegador não deixa)
      if (audio.contexto?.state === 'running') setFalando(true)
    }, vez === 0 ? 900 : 150)
    return () => { vivo = false; window.clearTimeout(t); audio.parar(); setFalando(false) }
  }, [guia, vez, ativo])
  // As animações especiais de chegada (voo/nascimento) valem só na entrada da tela;
  // depois disso, trocar de guia usa sempre a mola normal do carrossel.
  const [chegando, setChegando] = useState(!!origem || nascer)
  useEffect(() => {
    if (!chegando) return
    const t = setTimeout(() => setChegando(false), 1700)
    return () => clearTimeout(t)
  }, [chegando])

  useLayoutEffect(() => {
    // mede já, antes da pintura: o orbe principal existe desde o 1º quadro (sem "buraco" na transição)
    const r0 = palco.current!.getBoundingClientRect()
    setDim({ w: r0.width, h: r0.height, x: r0.left, y: r0.top })
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect
      const r = palco.current!.getBoundingClientRect()
      setDim((d) => (d && Math.abs(d.w - w) < 2 && Math.abs(d.h - h) < 2 ? d : { w, h, x: r.left, y: r.top }))
    })
    ro.observe(palco.current!)
    return () => ro.disconnect()
  }, [])

  const escolher = (i: number) => {
    if (i < 0 || i >= ids.length) return
    audio.destravar() // dentro do gesto: a saudação pode tocar
    setChegando(false)
    aoEscolher(ids[i])
    setPulso((p) => p + 1)
  }

  // Orbe principal o maior possível: até 68% da largura e o que sobrar de altura (menos o nome).
  const RODAPE = 100 // nome, saudação (2 linhas) e os pontinhos
  const tamanho = dim ? Math.round(Math.min(dim.w * 0.68, dim.h - RODAPE - 12, 320)) : 0
  const lateral = 0.5 // escala do guia que fica espiando na borda
  const deslocamento = tamanho * (0.5 + lateral / 2) + 22
  const centroY = dim ? (dim.h - RODAPE) / 2 : 0

  return (
    <div ref={palco} role="radiogroup" aria-label="Escolha seu guia" className="absolute inset-0">
      {dim && tamanho > 56 && (
        <>
          <motion.div
            className="absolute inset-0 touch-pan-y"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.22}
            onDragEnd={(_, info) => {
              if (info.offset.x < -40 || info.velocity.x < -400) escolher(sel + 1)
              else if (info.offset.x > 40 || info.velocity.x > 400) escolher(sel - 1)
            }}
          >
            {ids.map((id, i) => {
              const pos = i - sel
              const principal = pos === 0
              // FLIP: o principal nasce onde o orbe da tela anterior estava e desliza até aqui
              const voo = principal && origem
                ? {
                    x: origem.left + origem.width / 2 - (dim.x + dim.w / 2),
                    y: origem.top + origem.height / 2 - (dim.y + centroY),
                    scale: origem.width / tamanho,
                    opacity: 1,
                  }
                : principal && nascer
                  ? { x: 0, y: 0, scale: 0.03, opacity: 1 } // bolinha que cresce
                  : origem || nascer
                    ? { x: pos * deslocamento, scale: lateral, opacity: 0 }
                    : false
              return (
                <motion.button
                  key={id}
                  data-orbe-principal={principal || undefined}
                  type="button"
                  role="radio"
                  aria-checked={pos === 0}
                  aria-label={GUIAS[id].nome}
                  className="absolute rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                  initial={voo}
                  animate={{ x: pos * deslocamento, y: 0, scale: principal ? 1 : lateral, opacity: principal ? 1 : 0.42 }}
                  whileTap={{ scale: principal ? 0.97 : lateral * 0.94 }}
                  transition={
                    !chegando
                      ? { type: 'spring', bounce: 0.22, duration: 0.6 }
                      : origem && principal
                        ? // decola um instante depois de montar: a tela já foi desenhada, nada pesa no voo
                          { type: 'spring', bounce: 0.08, duration: 1.05, delay: 0.06 }
                        : nascer && principal
                          ? { type: 'spring', bounce: 0.38, duration: 1.15, delay: 0.32 }
                          : { type: 'spring', bounce: 0.22, duration: 0.6, opacity: { duration: 0.6, delay: nascer ? 1 : 0.45 } }
                  }
                  // ao sair da tela, o principal some na hora: o orbe da próxima tela continua o movimento
                  style={{ width: tamanho, height: tamanho, left: dim.w / 2 - tamanho / 2, top: centroY - tamanho / 2, visibility: principal && esconderPrincipal ? 'hidden' : 'visible' }}
                  onTap={() => { if (pos === 0) { audio.destravar(); setPulso((p) => p + 1); setVez((v) => v + 1) } else escolher(i) }}
                >
                  <OrbeGuia id={id} tamanho={tamanho} falando={principal && falando} pulso={principal ? pulso : 0} semEntrada={principal && (!!origem || nascer)} continuidade={principal ? 'principal' : undefined} ativo={ativo} />
                </motion.button>
              )
            })}
          </motion.div>

          <div className="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-3" style={{ top: centroY + tamanho / 2 + 14 }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.b
                key={guia}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="text-[22px] font-bold tracking-[-0.02em]"
              >
                {GUIAS[guia].nome}
              </motion.b>
            </AnimatePresence>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={guia}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, delay: 0.1 }}
                className="max-w-[300px] px-6 text-center text-[13.5px] leading-snug text-tinta-2"
              >
                {TEXTO_SAUDACAO[guia]}
              </motion.p>
            </AnimatePresence>
            <div className="flex gap-1.5" aria-hidden>
              {ids.map((id) => (
                <span key={id} className={cn('h-1.5 rounded-full transition-all duration-300', id === guia ? 'w-4 bg-tinta' : 'w-1.5 bg-tinta-3')} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function OrbeGuia({ id, tamanho, pulso, falando, semEntrada, continuidade, ativo }: { id: GuiaId; tamanho: number; pulso: number; falando: boolean; semEntrada: boolean; continuidade?: string; ativo: boolean }) {
  const nivel = useRef(0)
  const [estado, setEstado] = useState<'ocioso' | 'falando'>('ocioso')

  // Ao ser escolhido (ou tocado), o guia "dá oi" pulsando — em silêncio: a voz só começa na conversa.
  useEffect(() => {
    if (!pulso) return
    let vivo = true
    setEstado('falando')
    const inicio = performance.now()
    const pulsar = () => {
      const t = performance.now() - inicio
      nivel.current = vivo && t < 900 ? Math.abs(Math.sin(t / 85)) * 0.8 : 0
      if (vivo && t < 900) requestAnimationFrame(pulsar)
      else if (vivo) setEstado('ocioso')
    }
    pulsar()
    return () => { vivo = false; nivel.current = 0 }
  }, [pulso])

  return (
    <Orbe
      estado={falando ? 'falando' : estado}
      tamanho={tamanho}
      paleta={GUIAS[id].cor}
      semEntrada={semEntrada}
      continuidade={continuidade}
      ativo={ativo}
      nivelGuia={() => (falando ? audio.nivelGuia() : nivel.current)}
      nivelMic={() => 0}
    />
  )
}
