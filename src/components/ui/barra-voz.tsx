/**
 * Barra inferior do modo voz, no layout do voice do ChatGPT:
 * [ + | campo "Digite sua resposta" | ↑ ]  [ microfone ]  [ X ]
 * Campo clonado de jahed/chatgpt-prompt-input (21st.dev): pílula, "+" à esquerda,
 * botão de enviar que só aparece com texto. Microfone e X seguem a especificação do orbe.
 */
import * as React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, AudioLines, Keyboard, Mic, MicOff, Plus, RotateCcw, X } from 'lucide-react'
import { OndasMicrofone } from '@/components/ui/ondas-microfone'
import { cn } from '@/lib/utils'
import { mascararTelefone } from '@/conversa/entender'
import type { Espera } from '@/conversa/motor'

function mascararData(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8)
  if (d.length <= 2) return d
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`
}

type Props = {
  espera: Espera | null
  modo: 'voz' | 'texto'
  mudo: boolean
  ouvindo: boolean
  /** Microfone aberto ouvindo a resposta (mostra as ondas). */
  escutando?: boolean
  /** A pessoa já começou a falar (aparece o botão "pronto"). */
  falou?: boolean
  /** Terminou de falar; o texto está sendo entendido. */
  transcrevendo?: boolean
  nivelMic?: () => number
  vozSuportada: boolean
  aoEnviar: (texto: string) => void
  aoMicrofone: () => void
  /** Sem `aoSair`, o X não aparece na barra (a tela põe o "Sair" em outro lugar). */
  aoSair?: () => void
  aoTrocarModo: (m: 'voz' | 'texto') => void
  aoRecomecar: () => void
  aoFocar?: (focado: boolean) => void
  /** Tocou nas ondas: quer digitar em vez de falar. */
  aoDigitar?: () => void
  /** Botão "pronto": terminou de falar. */
  aoConcluir?: () => void
}

export function BarraVoz({ espera, modo, mudo, ouvindo, escutando = false, falou = false, transcrevendo = false, nivelMic, vozSuportada, aoEnviar, aoMicrofone, aoSair, aoTrocarModo, aoRecomecar, aoFocar, aoDigitar, aoConcluir }: Props) {
  const [valor, setValor] = React.useState('')
  const [menu, setMenu] = React.useState(false)
  const input = React.useRef<HTMLInputElement>(null)
  const tipo = espera?.teclado ?? 'text'
  const temValor = valor.trim().length > 0
  const mostrarOndas = modo === 'voz' && !mudo && (escutando || transcrevendo) && !temValor && !!nivelMic

  // Abre o teclado quando o motor prefere digitar (e-mail, ou depois de falhas na voz) ou no modo texto.
  React.useEffect(() => {
    setValor('')
    // pergunta com opções: fecha o teclado para as opções e a conversa aparecerem inteiras
    if (espera?.opcoes && document.activeElement === input.current) input.current?.blur()
    if (espera && !espera.opcoes && (modo === 'texto' || espera.preferirTeclado)) {
      const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 250)
      return () => clearTimeout(t)
    }
  }, [espera, modo])

  const mudar = (v: string) => setValor(tipo === 'tel' ? mascararTelefone(v) : tipo === 'numeric' ? mascararData(v) : v)

  // toque duplo no enviar / Enter + toque juntos: o 2º envio chega antes da tela atualizar — ignora
  const ultimoEnvio = React.useRef(0)
  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    if (!temValor || performance.now() - ultimoEnvio.current < 600) return
    ultimoEnvio.current = performance.now()
    aoEnviar(valor)
    setValor('')
  }

  const placeholder = espera ? espera.placeholder : modo === 'voz' ? 'Ou digite aqui' : 'Digite sua resposta'

  return (
    <div className="relative flex items-center gap-2">
      <AnimatePresence>
        {menu && (
          <>
            <motion.button
              key="fundo" aria-label="Fechar menu" className="fixed inset-0 z-20 cursor-default"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)}
            />
            <motion.div
              key="menu"
              role="menu"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
              className="absolute bottom-[62px] left-0 z-30 w-64 origin-bottom-left rounded-2xl bg-superficie-2 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,.45)] ring-1 ring-linha"
            >
              {vozSuportada && (
                <ItemMenu
                  icone={modo === 'voz' ? <Keyboard /> : <AudioLines />}
                  onClick={() => { setMenu(false); aoTrocarModo(modo === 'voz' ? 'texto' : 'voz') }}
                >
                  {modo === 'voz' ? 'Prefiro digitar' : 'Prefiro falar'}
                </ItemMenu>
              )}
              <ItemMenu icone={<RotateCcw />} onClick={() => { setMenu(false); aoRecomecar() }}>
                Recomeçar do zero
              </ItemMenu>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <form
        onSubmit={enviar}
        onClick={() => input.current?.focus()}
        className="relative flex h-[52px] min-w-0 flex-1 cursor-text items-center gap-1 rounded-full bg-superficie pr-1.5 pl-1.5 ring-1 ring-linha transition-shadow focus-within:ring-white/20"
      >
        <button
          type="button"
          aria-label="Mais opções"
          aria-expanded={menu}
          onClick={(e) => { e.stopPropagation(); setMenu((m) => !m) }}
          className="grid size-10 shrink-0 place-items-center rounded-full text-tinta transition-colors active:bg-superficie-2"
        >
          <Plus className={cn('size-[22px] transition-transform duration-300', menu && 'rotate-45')} strokeWidth={1.75} />
        </button>
        <input
          ref={input}
          value={valor}
          onChange={(e) => mudar(e.target.value)}
          // foi digitar com o microfone aberto: para de gravar (senão a fala entraria junto com o texto)
          onFocus={() => { aoFocar?.(true); if (escutando) aoDigitar?.() }}
          onBlur={() => aoFocar?.(false)}
          placeholder={placeholder}
          aria-label={placeholder}
          inputMode={tipo === 'numeric' ? 'numeric' : tipo === 'tel' ? 'tel' : tipo === 'email' ? 'email' : 'text'}
          type={tipo === 'email' ? 'email' : tipo === 'tel' ? 'tel' : 'text'}
          autoComplete={espera?.autocomplete ?? 'off'}
          autoCapitalize={tipo === 'email' ? 'none' : 'sentences'}
          autoCorrect={tipo === 'email' ? 'off' : 'on'}
          enterKeyHint="send"
          className={cn('min-w-0 flex-1 bg-transparent text-[16px] text-tinta placeholder:text-tinta-3 transition-opacity duration-200 focus:outline-none', mostrarOndas && 'opacity-0')}
        />
        {/* ondas do microfone por cima do campo: tocar nelas = quero digitar */}
        <AnimatePresence>
          {mostrarOndas && (
            <motion.button
              key="ondas"
              type="button"
              aria-label={transcrevendo ? 'Entendendo o que você disse' : 'Ouvindo. Toque para digitar'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.25 }}
              onClick={(e) => { e.stopPropagation(); if (!transcrevendo) { aoDigitar?.(); input.current?.focus() } }}
              className={cn('absolute inset-y-0 left-12 flex items-center', falou && !transcrevendo ? 'right-12' : 'right-4')}
            >
              <OndasMicrofone nivel={nivelMic!} congelado={transcrevendo} className="h-7" />
            </motion.button>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {mostrarOndas && falou && !transcrevendo && (
            <motion.button
              key="pronto"
              type="button"
              aria-label="Pronto, terminei de falar"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', bounce: 0.35, duration: 0.35 }}
              onClick={(e) => { e.stopPropagation(); aoConcluir?.() }}
              className="relative z-10 ml-auto grid size-9 shrink-0 place-items-center rounded-full bg-tinta text-fundo active:scale-95"
            >
              <ArrowUp className="size-5" strokeWidth={2.25} />
            </motion.button>
          )}
          {temValor && (
            <motion.button
              type="submit"
              aria-label="Enviar"
              // não tira o foco do campo: o teclado continua aberto para a próxima resposta
              onMouseDown={(e) => e.preventDefault()}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', bounce: 0.35, duration: 0.35 }}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-tinta text-fundo active:scale-95"
            >
              <ArrowUp className="size-5" strokeWidth={2.25} />
            </motion.button>
          )}
        </AnimatePresence>
      </form>

      <BotaoMicrofone modo={modo} mudo={mudo} ouvindo={ouvindo} vozSuportada={vozSuportada} onClick={aoMicrofone} />

      {/* o X (sair) fica no topo, embaixo da logo: aqui, ao lado do campo, parecia o botão de enviar */}
      {aoSair && (
        <button
          type="button"
          aria-label="Encerrar conversa"
          onClick={aoSair}
          className="grid size-[52px] shrink-0 place-items-center rounded-full bg-white text-fundo-borda transition-transform duration-150 active:scale-[0.94]"
        >
          <X className="size-5" strokeWidth={2.25} />
        </button>
      )}
    </div>
  )
}

function BotaoMicrofone({ modo, mudo, ouvindo, vozSuportada, onClick }: { modo: 'voz' | 'texto'; mudo: boolean; ouvindo: boolean; vozSuportada: boolean; onClick: () => void }) {
  if (!vozSuportada) return null
  const desligado = modo === 'voz' && mudo
  const rotulo = modo === 'texto' ? 'Falar em vez de digitar' : mudo ? 'Ativar microfone' : 'Desativar microfone'
  return (
    <button
      type="button"
      aria-label={rotulo}
      aria-pressed={desligado}
      onClick={() => { navigator.vibrate?.(10); onClick() }}
      className={cn(
        'relative grid size-[52px] shrink-0 place-items-center rounded-full ring-1 transition-[background-color,color,transform] duration-200 active:scale-[0.94]',
        desligado ? 'bg-tinta text-fundo ring-transparent' : 'bg-superficie text-tinta ring-linha',
      )}
    >
      {modo === 'texto' ? <AudioLines className="size-[22px]" strokeWidth={1.75} /> : mudo ? <MicOff className="size-[22px]" strokeWidth={1.75} /> : <Mic className="size-[22px]" strokeWidth={1.75} />}
      {ouvindo && !desligado && modo === 'voz' && (
        <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-orbe-1 motion-safe:animate-pulse" />
      )}
    </button>
  )
}

function ItemMenu({ icone, children, onClick }: { icone: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-tinta transition-colors active:bg-white/[0.06] [&_svg]:size-[18px] [&_svg]:text-tinta-2"
    >
      {icone}
      {children}
    </button>
  )
}
