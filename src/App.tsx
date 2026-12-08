import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Gamepad2 } from 'lucide-react'
import type { Dados } from '@/conversa/motor'
import type { GuiaId } from '@/conversa/roteiro'
import { BoasVindas } from '@/telas/BoasVindas'
import { Conversa } from '@/telas/Conversa'
import { Vinheta } from '@/telas/Vinheta'
import { audio } from '@/voz/audio'
import { vozSuportada } from '@/voz/ouvir'

type Tela = 'vinheta' | 'inicio' | 'conversa' | 'jogo'
const CHAVE = 'tv-anchieta:conversa'
const CHAVE_VINHETA = 'tv-anchieta:vinheta-vista'

/** Vinheta só na primeira visita. Para rever: adicione ?vinheta na URL. */
function deveMostrarVinheta() {
  if (new URLSearchParams(location.search).has('vinheta')) return true
  try { return !localStorage.getItem(CHAVE_VINHETA) } catch { return true }
}

function progressoSalvo(): { guia: GuiaId } | null {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
    return s && Object.keys(s.dados ?? {}).length ? s : null
  } catch {
    return null
  }
}

/**
 * Troca de telas sem "piscar": a tela que sai e a que entra coexistem por um instante.
 * A que sai some devagar; a que entra anima os próprios elementos. O orbe não some:
 * a tela nova recebe o retângulo do orbe antigo (`origem`) e o faz deslizar até o lugar novo.
 */
export default function App() {
  const [tela, setTela] = useState<Tela>(() => (deveMostrarVinheta() ? 'vinheta' : 'inicio'))
  const [origem, setOrigem] = useState<DOMRect | null>(null)
  const [nascer, setNascer] = useState(false)
  const [guia, setGuia] = useState<GuiaId>(() => progressoSalvo()?.guia ?? 'theo')
  const [modo, setModo] = useState<'voz' | 'texto'>('voz')
  const [salvo, setSalvo] = useState(() => !!progressoSalvo())
  const [sessao, setSessao] = useState(0)

  const ir = (t: Tela, rect: DOMRect | null = null, nasce = false) => {
    setOrigem(rect)
    setNascer(nasce)
    setTela(t)
  }

  const comecar = async (g: GuiaId, m: 'voz' | 'texto', rect: DOMRect | null) => {
    audio.destravar() // dentro do toque: libera o áudio no iOS
    // pede o microfone agora (no contexto do toque); ele só abre de verdade na vez da pessoa
    let modoFinal = m
    if (m === 'voz' && vozSuportada && (await audio.pedirPermissaoMicrofone()) !== 'ok') modoFinal = 'texto'
    if (!vozSuportada) modoFinal = 'texto'
    setGuia(g)
    setModo(modoFinal)
    setSessao((s) => s + 1)
    ir('conversa', rect)
  }

  const recomecar = () => {
    try { localStorage.removeItem(CHAVE) } catch { /* ok */ }
    setSalvo(false)
    ir('inicio')
  }

  // quanto tempo a tela que sai leva para sumir
  const saida = tela === 'inicio' ? 0.65 : 0.5

  return (
    <div className="relative h-full overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.div
          key={tela + sessao}
          className="absolute inset-0"
          exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: saida, ease: [0.4, 0, 0.2, 1] } }}
        >
          {tela === 'vinheta' && (
            <Vinheta
              aoEntrar={() => {
                try { localStorage.setItem(CHAVE_VINHETA, '1') } catch { /* ok */ }
                ir('inicio', null, true)
              }}
            />
          )}
          {tela === 'inicio' && (
            <BoasVindas guiaInicial={guia} temProgresso={salvo} aoComecar={comecar} aoRecomecar={recomecar} origem={origem} nascer={nascer} />
          )}
          {tela === 'conversa' && (
            <Conversa
              guia={guia}
              modo={modo}
              origem={origem}
              aoSair={(rect) => { audio.fecharMicrofone(); setSalvo(!!progressoSalvo()); ir('inicio', rect) }}
              aoRecomecar={recomecar}
              aoConcluir={(_d: Dados) => { audio.fecharMicrofone(); ir('jogo') }}
            />
          )}
          {tela === 'jogo' && (
            <motion.main
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mx-auto flex h-full max-w-[480px] flex-col items-center justify-center gap-3 px-8 text-center"
            >
              <Gamepad2 className="size-10 text-tinta-2" strokeWidth={1.5} />
              <h1 className="text-[26px] font-bold tracking-[-0.02em]">O jogo vem aí</h1>
              <p className="text-[15px] leading-relaxed text-tinta-2">Essa é a próxima etapa que vamos construir.</p>
              <button type="button" onClick={() => ir('inicio')} className="mt-4 h-12 rounded-full bg-superficie px-6 text-[15px] font-semibold ring-1 ring-linha">
                Voltar ao início
              </button>
            </motion.main>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
