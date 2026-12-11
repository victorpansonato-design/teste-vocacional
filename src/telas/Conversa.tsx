import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useReducedMotion } from 'motion/react'
import { ArrowDown, Gamepad2, MessageCircle, Sparkles, X } from 'lucide-react'
import { Orbe } from '@/components/orbe/Orbe'
import { BarraAbas } from '@/components/ui/barra-abas'
import { BarraVoz } from '@/components/ui/barra-voz'
import { Balao, Digitando, ListaMensagens, Mensagem, TextoDigitando } from '@/components/ui/mensagem'
import { TextShimmer } from '@/components/ui/text-shimmer'
import { ROTULO_ESCOLARIDADE } from '@/conversa/entender'
import type { Dados } from '@/conversa/motor'
import { GUIAS, type GuiaId } from '@/conversa/roteiro'
import { useConversa, type Mensagem as Msg } from '@/conversa/useConversa'
import { cn } from '@/lib/utils'
import { useViewport } from '@/lib/viewport'
import { audio } from '@/voz/audio'
import logo from '@/assets/logo-grupo-anchieta.png'
import { Carteirinha } from './Carteirinha'

const CAMPOS: (keyof Dados)[] = ['nomeCompleto', 'nascimento', 'escolaridade', 'cidade', 'telefone', 'email', 'consentimento']
const TAMANHO_ORBE = 216

type Props = {
  guia: GuiaId
  modo: 'voz' | 'texto'
  /** Onde estava o orbe na tela anterior: ele nasce ali e desliza até o lugar dele aqui. */
  origem?: DOMRect | null
  aoSair: (orbe: DOMRect | null) => void
  /** Há partidas terminadas neste aparelho (a aba Resultado abre o histórico). */
  temResultados?: boolean
  aoResultados?: () => void
  aoRecomecar: () => void
  aoConcluir: (d: Dados, orbe: DOMRect | null) => void
}

// os elementos da tela aparecem devagar enquanto o orbe faz o voo
// opacidade inicial 0.001 (invisível ao olho): o Chrome já rasteriza os textos no 1º quadro,
// em vez de rasterizar no meio do voo do orbe (o que travava 40 ms por quadro).
const aparecer = (atraso = 0) => ({
  initial: { opacity: 0.001, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay: 0.3 + atraso, ease: [0.22, 1, 0.36, 1] as const },
})

export function Conversa({ guia, modo: modoInicial, origem, aoSair, aoRecomecar, aoConcluir, temResultados = false, aoResultados }: Props) {
  const c = useConversa(guia, modoInicial)
  const presente = useIsPresent()
  const vooRef = useRef<HTMLDivElement>(null)
  const orbeRef = useRef<HTMLDivElement>(null)
  const vooX = useMotionValue(0)
  const vooY = useMotionValue(0)
  const vooS = useMotionValue(1)

  // FLIP: posiciona o orbe sobre o da tela anterior (antes de pintar) e anima até o lugar natural.
  useLayoutEffect(() => {
    if (!origem || !orbeRef.current) return
    // mede o orbe VISÍVEL (já na escala compacta), não a caixa sem escala
    const r = orbeRef.current.getBoundingClientRect()
    vooX.set(origem.left + origem.width / 2 - (r.left + r.width / 2))
    vooY.set(origem.top + origem.height / 2 - (r.top + r.height / 2))
    vooS.set(origem.width / r.width)
    // um único voo suave até a posição final, sem quique perceptível
    const mola = { type: 'spring' as const, bounce: 0.08, duration: 1.05 }
    // Decola só depois de 2 quadros: a tela nova já foi montada e rasterizada com o orbe parado
    // exatamente onde estava (nada muda visualmente). Assim nenhum trabalho pesado cai no meio do voo.
    let a: { stop: () => void }[] = []
    let r2 = 0
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        a = [animate(vooX, 0, mola), animate(vooY, 0, mola), animate(vooS, 1, mola)]
      })
    })
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); a.forEach((x) => x.stop()) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [confirmarSaida, setConfirmarSaida] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [tocada, setTocada] = useState<string | null>(null)
  const vp = useViewport()
  const reduzir = useReducedMotion()
  const { suspender } = c

  const coletados = CAMPOS.filter((k) => c.dados[k]).length

  // carteirinha de jogador: a cada campo novo ela desce do topo, carimba e se recolhe
  const [carteirinha, setCarteirinha] = useState<{ aberta: boolean; destaque: keyof Dados | null }>({ aberta: false, destaque: null })
  const vistos = useRef<Set<string> | null>(null)
  useEffect(() => {
    const agora = new Set(CAMPOS.filter((k) => c.dados[k]))
    // a 1ª leitura (conversa retomada) não dispara a carteirinha
    if (vistos.current === null) { vistos.current = agora; return }
    const novo = [...agora].find((k) => !vistos.current!.has(k))
    vistos.current = agora
    if (!novo) return
    setCarteirinha({ aberta: true, destaque: novo })
    audio.sinal('conectar')
    const t = window.setTimeout(() => setCarteirinha((x) => ({ ...x, aberta: false })), 2600)
    return () => window.clearTimeout(t)
  }, [c.dados])
  const ouvindo = c.estadoOrbe === 'ouvindo' || c.estadoOrbe === 'usuario_falando'
  const teclado = vp.teclado

  // ── rolagem da conversa ──
  // Segue a última mensagem SÓ enquanto a pessoa está no fim. Se ela subiu para reler, a tela
  // fica onde ela deixou (a fala continua) e aparece "Novas mensagens" para voltar.
  const rolagem = useRef<HTMLDivElement>(null)
  const conteudo = useRef<HTMLDivElement>(null)
  const colado = useRef(true)
  const dedo = useRef(false)
  const [novas, setNovas] = useState(false)

  const irProFim = useCallback((suave: boolean) => {
    const el = rolagem.current
    if (!el || dedo.current) return
    const alvo = el.scrollHeight - el.clientHeight
    if (alvo - el.scrollTop < 2) return
    el.scrollTo({ top: alvo, behavior: suave && !reduzir ? 'smooth' : 'auto' })
  }, [reduzir])

  // mensagem nova, opções, "digitando" (conteúdo cresce) ou teclado abrindo (área encolhe)
  useLayoutEffect(() => {
    const el = rolagem.current
    const ct = conteudo.current
    if (!el || !ct) return
    let alturaAntes = ct.offsetHeight
    const ro = new ResizeObserver(() => {
      const cresceu = ct.offsetHeight > alturaAntes
      alturaAntes = ct.offsetHeight
      if (colado.current) irProFim(cresceu)
    })
    ro.observe(ct)
    ro.observe(el)
    return () => ro.disconnect()
  }, [irProFim])

  const totalMsgs = c.mensagens.length
  const autorUltima = c.mensagens[totalMsgs - 1]?.autor
  useEffect(() => {
    if (!totalMsgs) return
    // a pessoa respondeu: sempre volta para o fim (ela quer ver a resposta dela)
    if (autorUltima === 'usuario') { colado.current = true; setNovas(false); irProFim(true) }
    else if (!colado.current) setNovas(true)
  }, [totalMsgs, autorUltima, irProFim])

  useEffect(() => {
    if (teclado) { colado.current = true; setNovas(false); irProFim(false) }
  }, [teclado, irProFim])

  // O app só rola para BAIXO (rumo ao fim). Então: conversa subiu = foi a pessoa (dedo, roda do
  // mouse, barra de rolagem, teclado) → para de seguir. Voltou ao fim = volta a seguir.
  const topoAntes = useRef(0)
  const aoRolar = () => {
    const el = rolagem.current
    if (!el) return
    const antes = topoAntes.current
    topoAntes.current = el.scrollTop
    const distancia = el.scrollHeight - el.scrollTop - el.clientHeight
    // subiu e não está colado no fim (subir "por ajuste", quando a área cresce, termina no fim)
    if (el.scrollTop < antes - 1 && distancia > 2) colado.current = false
    else if (distancia < 24) {
      colado.current = true
      setNovas(false)
    }
  }
  const soltarDedo = () => {
    dedo.current = false
    // conteúdo que chegou enquanto o dedo estava na tela: alcança, se a pessoa ficou no fim.
    // Espera um pouco: num deslize rápido o evento de rolagem chega DEPOIS do dedo sair.
    setTimeout(() => { if (colado.current && !dedo.current) irProFim(true) }, 300)
  }
  const voltarProFim = () => { colado.current = true; setNovas(false); irProFim(true) }

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 2200)
    return () => clearTimeout(t)
  }, [aviso])

  // opção tocada: as outras travam (2º toque, dois dedos) até a próxima pergunta
  useEffect(() => setTocada(null), [c.espera])

  // botão/gesto "voltar" do celular: abre (ou fecha) o "Sair da conversa?"
  useEffect(() => {
    const voltar = () => setConfirmarSaida((v) => !v)
    window.addEventListener('tv:voltar', voltar)
    return () => window.removeEventListener('tv:voltar', voltar)
  }, [])

  // "Sair da conversa?" aberto: não grava nada enquanto a pessoa decide
  useEffect(() => { suspender('dialogo', confirmarSaida) }, [confirmarSaida, suspender])

  // Orbe do tamanho que a tela comporta: grande em telas altas, menor em telas baixas (iPhone SE,
  // Android pequeno), mínimo com o teclado aberto — a conversa precisa de espaço para ser lida.
  const escalaOrbe = teclado ? 0.3 : Math.min(0.68, Math.max(0.42, 0.42 + ((vp.altura - 560) * 0.26) / 220))
  // abas (Jogo/Resultado ainda bloqueadas) saem do caminho com teclado ou em telas baixas
  const mostrarAbas = !teclado && vp.altura >= 640

  return (
    <main
      className={cn(
        'relative mx-auto flex h-full max-w-[480px] flex-col',
        teclado ? 'pt-1.5 pb-2' : 'pt-[calc(env(safe-area-inset-top)+10px)] pb-[calc(env(safe-area-inset-bottom)+10px)]',
      )}
    >
      {/* topo (some com o teclado aberto: o espaço vai para a conversa) */}
      <motion.div
        className="shrink-0 overflow-hidden"
        initial={false}
        animate={{ height: teclado ? 0 : 44, opacity: teclado ? 0 : 1 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
      >
      <motion.header {...aparecer()} className="flex h-11 shrink-0 items-center justify-between px-5">
        <img src={logo} alt="Grupo Anchieta" className="h-6 w-auto" />
        <button
          type="button"
          className="flex items-center gap-2.5"
          aria-label={`Carteirinha de jogador: ${coletados} de ${CAMPOS.length} informações`}
          onClick={() => setCarteirinha((x) => ({ aberta: !x.aberta, destaque: null }))}
        >
          <span className="text-[12px] font-medium text-tinta-2 tabular-nums">{coletados}/{CAMPOS.length}</span>
          <span className="h-1 w-14 overflow-hidden rounded-full bg-superficie-2">
            <motion.span
              className="block h-full rounded-full bg-tinta"
              animate={{ width: `${(coletados / CAMPOS.length) * 100}%` }}
              transition={{ type: 'spring', bounce: 0.15, duration: 0.8 }}
            />
          </span>
        </button>
      </motion.header>
      </motion.div>

      {/* orbe */}
      <motion.div
        className="relative shrink-0"
        initial={false}
        animate={{ height: Math.round(TAMANHO_ORBE * escalaOrbe) + (teclado ? 8 : 20) }}
        transition={{ type: 'spring', bounce: 0.12, duration: 0.7 }}
      >
        {/* sair: embaixo da logo, longe do campo de resposta (lá parecia o botão de enviar) */}
        <motion.button
          {...aparecer()}
          type="button"
          aria-label="Encerrar conversa"
          onClick={() => setConfirmarSaida(true)}
          className="absolute top-1 left-4 z-10 flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-tinta-2 transition-colors active:bg-superficie-2"
        >
          <X className="size-4" strokeWidth={2.25} aria-hidden="true" />
          Sair
        </motion.button>
        <motion.div
          ref={vooRef}
          className="absolute top-1/2 left-1/2 -mt-[108px] -ml-[108px]"
          // ao sair, este orbe some na hora: o da próxima tela continua o movimento
          style={{ width: TAMANHO_ORBE, height: TAMANHO_ORBE, x: vooX, y: vooY, scale: vooS, visibility: presente ? 'visible' : 'hidden' }}
        >
          <motion.div ref={orbeRef} data-orbe-principal initial={false} animate={{ scale: escalaOrbe }} transition={{ type: 'spring', bounce: 0.15, duration: 0.7 }}>
            <Orbe
              estado={c.estadoOrbe}
              tamanho={TAMANHO_ORBE}
              paleta={GUIAS[guia].cor}
              semEntrada={!!origem}
              continuidade="principal"
              ativo={presente}
              nivelGuia={() => audio.nivelGuia()}
              nivelMic={() => audio.nivelMic()}
            />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* transcrição: tocar aqui NÃO interrompe o guia; rolar para cima não é puxado de volta */}
      <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={rolagem}
        onScroll={aoRolar}
        onTouchStart={() => { dedo.current = true }}
        onTouchEnd={soltarDedo}
        onTouchCancel={soltarDedo}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-3 [mask-image:linear-gradient(to_bottom,transparent,black_28px,black)]"
      >
        <ListaMensagens ref={conteudo}>
          {c.mensagens.map((m, i) => (
            <ItemConversa key={m.id} m={m} anterior={c.mensagens[i - 1]} proxima={c.mensagens[i + 1]} guia={guia} />
          ))}
          {c.parcial && (
            <Mensagem autor="usuario">
              <Balao className="opacity-60">{c.parcial}</Balao>
            </Mensagem>
          )}
          {c.transcrevendo && <Digitando lado="usuario" />}
          {c.estadoOrbe === 'pensando' && !c.transcrevendo && <Digitando />}
        </ListaMensagens>
      </div>
      <AnimatePresence>
        {novas && (
          <motion.button
            type="button"
            onClick={voltarProFim}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }}
            className="absolute bottom-3 left-1/2 z-10 -ml-[78px] flex h-9 w-[156px] items-center justify-center gap-1.5 rounded-full bg-superficie-2 text-[13px] font-semibold text-tinta shadow-[0_8px_24px_rgba(0,0,0,.45)] ring-1 ring-linha active:scale-95"
          >
            <ArrowDown className="size-4" strokeWidth={2.25} />
            Novas mensagens
          </motion.button>
        )}
      </AnimatePresence>
      </div>

      {/* opções rápidas */}
      <AnimatePresence mode="popLayout">
        {c.espera?.opcoes && (
          <motion.div
            key={c.espera.campo + c.espera.opcoes.map((o) => o.valor).join()}
            className="flex shrink-0 flex-wrap gap-1.5 px-4 pb-3"
            style={{ pointerEvents: tocada ? 'none' : undefined }}
            exit={{ opacity: 0, y: 6, pointerEvents: 'none', transition: { duration: 0.15 } }}
          >
            {c.espera.opcoes.map((o, i) => (
              <motion.button
                key={o.valor}
                type="button"
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', bounce: 0.3, duration: 0.45, delay: i * 0.05 }}
                disabled={!!tocada}
                onClick={() => {
                  if (tocada) return
                  setTocada(o.valor)
                  c.escolherOpcao(o.valor, o.rotulo)
                }}
                className={cn(
                  'h-10 rounded-full px-3.5 text-[14.5px] font-medium ring-1 transition-[transform,opacity] active:scale-[0.96]',
                  o.valor === 'sim' ? 'bg-marca text-white ring-transparent' : 'bg-superficie text-tinta ring-linha',
                  tocada && tocada !== o.valor && 'opacity-40',
                )}
              >
                {o.rotulo}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* estado do microfone */}
      <div className={cn('flex shrink-0 items-center justify-center overflow-hidden text-[13px]', teclado ? 'h-0' : 'h-6')} aria-live="polite">
        {teclado ? null : c.modo === 'voz' && c.mudo ? (
          <span className="text-tinta-3">Microfone desligado</span>
        ) : c.modo === 'voz' && c.transcrevendo ? (
          <span className="text-tinta-3">Entendendo…</span>
        ) : c.modo === 'voz' && c.estadoOrbe === 'usuario_falando' ? (
          <span className="text-tinta-2">Ouvindo…</span>
        ) : c.modo === 'voz' && ouvindo ? (
          <TextShimmer as="span" duration={1.8} className="[--base-color:#6b6b6b] [--base-gradient-color:#f5f5f5]">
            Pode falar
          </TextShimmer>
        ) : null}
      </div>

      {/* barra de voz */}
      <motion.div {...aparecer(0.1)} className="shrink-0 px-4 pt-1">
        <BarraVoz
          espera={c.espera}
          modo={c.modo}
          mudo={c.mudo}
          ouvindo={ouvindo}
          escutando={c.escutando}
          falou={c.estadoOrbe === 'usuario_falando'}
          transcrevendo={c.transcrevendo}
          nivelMic={() => audio.nivelMic()}
          vozSuportada={c.vozSuportada}
          aoEnviar={c.enviarTexto}
          aoMicrofone={() => {
            // texto → volta para voz; ouvindo/mudo → liga/desliga; esperando no teclado → abre o microfone
            if (c.modo === 'texto') c.trocarModo('voz')
            else if (c.mudo || c.escutando) c.alternarMudo()
            else if (c.espera) c.falarAgora()
            else c.alternarMudo()
          }}
          aoDigitar={c.digitar}
          aoConcluir={c.concluirFala}
          aoTrocarModo={c.trocarModo}
          aoRecomecar={() => { c.recomecar(); aoRecomecar() }}
        />
      </motion.div>

      {/* abas */}
      <motion.div {...aparecer(0.18)} className={cn('relative shrink-0 px-4 pt-3', !mostrarAbas && 'hidden')}>
        <AnimatePresence>
          {aviso && (
            <motion.div
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
              className="absolute -top-8 left-1/2 -translate-x-1/2 rounded-full bg-superficie-2 px-3 py-1.5 text-[12.5px] whitespace-nowrap text-tinta ring-1 ring-linha"
            >
              {aviso}
            </motion.div>
          )}
        </AnimatePresence>
        <BarraAbas
          valor="conversa"
          abas={[
            { valor: 'conversa', rotulo: 'Conversa', icone: <MessageCircle /> },
            { valor: 'jogo', rotulo: 'Jogo', icone: <Gamepad2 />, bloqueada: !c.fim },
            { valor: 'resultado', rotulo: 'Resultado', icone: <Sparkles />, bloqueada: !temResultados },
          ]}
          aoMudar={(v) => {
            if (v === 'jogo') aoConcluir(c.dados, orbeRef.current?.getBoundingClientRect() ?? null)
            else if (v === 'resultado') aoResultados?.()
          }}
          aoTocarBloqueada={(a) => setAviso(a.valor === 'jogo' ? 'O jogo libera depois da conversa' : 'O resultado sai depois do jogo')}
        />
      </motion.div>

      <Carteirinha dados={c.dados} visivel={carteirinha.aberta} destaque={carteirinha.destaque} aoFechar={() => setCarteirinha((x) => ({ ...x, aberta: false }))} />

      {/* fim da conversa */}
      <AnimatePresence>
        {c.fim && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-x-0 bottom-0 z-30 rounded-t-[28px] bg-superficie px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+20px)] shadow-[0_-20px_60px_rgba(0,0,0,.5)]"
          >
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}>
              <p className="text-[13px] font-medium text-tinta-2">{temResultados ? 'Você já jogou' : 'Etapa 1 concluída'}</p>
              <h2 className="mt-1 text-[24px] font-bold tracking-[-0.02em]">{temResultados ? `E aí, ${c.dados.nome}! Bora de novo?` : `Bora pro jogo, ${c.dados.nome}?`}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-tinta-2">
                {temResultados
                  ? 'Seus resultados ficam salvos aqui. Dá pra rever os stories ou jogar de novo com outro personagem.'
                  : 'São escolhas rápidas, sem certo ou errado. No final, você recebe seu perfil e os cursos que combinam com você.'}
              </p>
              <button
                type="button"
                onClick={() => aoConcluir(c.dados, orbeRef.current?.getBoundingClientRect() ?? null)}
                className="mt-5 h-14 w-full rounded-full bg-marca text-[17px] font-semibold text-white active:scale-[0.98] active:bg-marca-escuro"
              >
                {temResultados ? 'Jogar de novo' : 'Começar o jogo'}
              </button>
              {temResultados && (
                <button
                  type="button"
                  onClick={aoResultados}
                  className="mt-2.5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-superficie-2 text-[17px] font-semibold text-tinta active:scale-[0.98]"
                >
                  <Sparkles className="size-5" aria-hidden="true" /> Ver meus resultados
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* o iPhone "prendeu" o áudio (ligação, Siri, outra aba): um toque destrava */}
      <AnimatePresence>
        {c.precisaToque && (
          <motion.button
            type="button"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={c.destravarAudio}
            className="absolute inset-0 z-[60] flex items-end justify-center bg-black/55 pb-[calc(env(safe-area-inset-bottom)+120px)]"
          >
            <span className="rounded-full bg-tinta px-6 py-3.5 text-[16px] font-semibold text-fundo shadow-[0_12px_40px_rgba(0,0,0,.4)]">
              Toque para continuar ouvindo
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* confirmação de saída */}
      <AnimatePresence>
        {confirmarSaida && (
          <>
            <motion.button
              aria-label="Cancelar" className="absolute inset-0 z-40 bg-black/60"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setConfirmarSaida(false)}
            />
            <motion.div
              role="dialog" aria-modal="true" aria-labelledby="titulo-sair"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', bounce: 0.12, duration: 0.5 }}
              className="absolute inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-superficie px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)]"
            >
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-superficie-2" />
              <h2 id="titulo-sair" className="text-[22px] font-bold tracking-[-0.02em]">Sair da conversa?</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-tinta-2">Seu progresso fica salvo neste aparelho. Quando voltar, a gente continua de onde parou.</p>
              <div className="mt-6 flex flex-col gap-2.5">
                <button type="button" onClick={() => setConfirmarSaida(false)} className="h-14 rounded-full bg-tinta text-[17px] font-semibold text-fundo active:scale-[0.98]">
                  Continuar conversa
                </button>
                <button
                  type="button"
                  onClick={() => { audio.sinal('desconectar'); audio.parar(); aoSair(orbeRef.current?.getBoundingClientRect() ?? null) }}
                  className="h-14 rounded-full bg-superficie-2 text-[17px] font-semibold text-tinta active:scale-[0.98]"
                >
                  Sair
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </main>
  )
}

function ItemConversa({ m, anterior, proxima, guia }: { m: Msg; anterior?: Msg; proxima?: Msg; guia: GuiaId }) {
  if (m.cartao === 'resumo' && m.dados) return <CartaoResumo d={m.dados} />
  if (m.cartao === 'termos') return <CartaoTermos />
  const primeiraDoGrupo = anterior?.autor !== m.autor || !!anterior?.cartao
  // "Lido" aparece quando o guia já respondeu àquela mensagem
  const lida = m.autor === 'usuario' && proxima?.autor === 'guia'
  return (
    <Mensagem
      autor={m.autor}
      nome={m.autor === 'guia' && primeiraDoGrupo ? GUIAS[guia].nome : undefined}
      rodape={lida ? 'Lido' : undefined}
      className={primeiraDoGrupo ? undefined : '-mt-2'}
    >
      <Balao>{m.autor === 'guia' ? <TextoDigitando texto={m.texto} visiveis={m.visiveis} /> : m.texto}</Balao>
    </Mensagem>
  )
}

function formatarData(iso?: string) {
  if (!iso) return ''
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

function CartaoResumo({ d }: { d: Dados }) {
  const linhas: [string, string | undefined][] = [
    ['Nome', d.nomeCompleto],
    ['Nascimento', formatarData(d.nascimento)],
    ['Estudos', d.escolaridade ? ROTULO_ESCOLARIDADE[d.escolaridade] : undefined],
    ['Cidade', d.cidade],
    ['WhatsApp', d.telefone],
    ['E-mail', d.email],
  ]
  return (
    <div className="w-full self-stretch rounded-[22px] bg-superficie p-4 motion-safe:animate-[surgir_500ms_cubic-bezier(0.22,1,0.36,1)]">
      <p className="mb-2 text-[12px] font-semibold tracking-[0.06em] text-tinta-3 uppercase">Seus dados</p>
      <dl className="divide-y divide-linha">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-[14px] text-tinta-2">{rotulo}</dt>
            <dd className="truncate text-right text-[15px] font-semibold">{valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function CartaoTermos() {
  return (
    <div className="w-full self-stretch rounded-[22px] bg-superficie p-4 text-[14px] leading-relaxed text-tinta-2 motion-safe:animate-[surgir_500ms_cubic-bezier(0.22,1,0.36,1)]">
      <p className="mb-2 text-[12px] font-semibold tracking-[0.06em] text-tinta-3 uppercase">Termos, resumidos</p>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>Usamos seus dados para enviar seu resultado e falar sobre os cursos do Grupo Anchieta.</li>
        <li>Não vendemos nem compartilhamos seus dados com terceiros.</li>
        <li>Você pode pedir para apagar tudo quando quiser.</li>
        <li>Tratamento conforme a LGPD (Lei 13.709/2018).</li>
      </ul>
    </div>
  )
}
