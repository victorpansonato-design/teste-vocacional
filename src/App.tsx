import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Smartphone } from 'lucide-react'
import { useViewport } from '@/lib/viewport'
import type { GuiaId } from '@/conversa/roteiro'
import { BoasVindas } from '@/telas/BoasVindas'
import { Vinheta } from '@/telas/Vinheta'
import { audio } from '@/voz/audio'
import { somUni } from '@/uni/som'

import { cadastroCompleto, lerConversa, lerJogador, lerResultados, lerUni, primeiroNomeSalvo, salvarConvite, salvarJogador } from '@/progresso/salvo'
import { lerHistorico } from '@/progresso/altitude'
import { decodificar, PARAMETRO, type Convite } from '@/jogo/final/convite'

type Tela = 'vinheta' | 'inicio' | 'jogo' | 'resultados'
const CHAVE_VINHETA = 'tv-anchieta:vinheta-vista'
const carregarAberturaRota = () => import('@/jogo/AberturaRota')
const AberturaRota = lazy(carregarAberturaRota)
const carregarUni = () => import('@/uni/TesteUni')
const TesteUni = lazy(carregarUni)
const Historico = lazy(() => import('@/jogo/HistoricoJogos'))
const Dupla = lazy(() => import('@/jogo/final/Amigo').then((m) => ({ default: m.Dupla })))

/**
 * Chegou por um convite ("jogue e compare comigo")? Guarda o convite, tira o código da barra de
 * endereço e devolve quem chamou. Quem já jogou neste aparelho vê a dupla na hora; quem não jogou,
 * vê ao terminar.
 */
function conviteDaUrl(): Convite | null {
  const q = new URLSearchParams(location.search)
  const codigo = q.get(PARAMETRO)
  if (!codigo) return null
  const url = new URL(location.href)
  url.searchParams.delete(PARAMETRO)
  history.replaceState(history.state, '', url)
  const c = decodificar(codigo)
  if (c) salvarConvite(codigo)
  return c
}

/** O teste rápido do Uni por um dia mora em /uni: mesma entrada e mesmo resultado, sem o jogo. */
const UNI = /^\/uni\/?$/.test(location.pathname)

function previaRota() {
  return new URLSearchParams(location.search).has('rota')
}

/** Vinheta só na primeira visita. Para rever: adicione ?vinheta na URL. No evento (/uni), sempre: é o começo do teste. */
function deveMostrarVinheta() {
  if (UNI) return true
  if (new URLSearchParams(location.search).has('vinheta')) return true
  try { return !localStorage.getItem(CHAVE_VINHETA) } catch { return true }
}

/** Recarregou no meio do teste rápido (ou abriu a prévia do resultado): volta direto para ele. */
const emAndamento = () => !!lerUni() || new URLSearchParams(location.search).has('final')

/** O guia escolhido da última vez (a conversa antiga também guardava). */
const GUIA_SALVO = 'tv-anchieta:guia'
function guiaSalvo(): GuiaId | null {
  try { const g = localStorage.getItem(GUIA_SALVO); if (g === 'nina' || g === 'theo') return g } catch { /* ok */ }
  return lerConversa()?.guia ?? null
}

/**
 * Troca de telas sem "piscar": a tela que sai e a que entra coexistem por um instante.
 * A que sai some devagar; a que entra anima os próprios elementos. O orbe não some:
 * a tela nova recebe o retângulo do orbe antigo (`origem`) e o faz deslizar até o lugar novo.
 */
export default function App() {
  const [tela, setTela] = useState<Tela>(() => (previaRota() || (UNI && emAndamento()) ? 'jogo' : deveMostrarVinheta() ? 'vinheta' : 'inicio'))
  const [origem, setOrigem] = useState<DOMRect | null>(null)
  const [nascer, setNascer] = useState(false)
  const [guia, setGuia] = useState<GuiaId>(() => (previaRota() ? 'nina' : guiaSalvo() ?? 'theo'))
  const [sessao, setSessao] = useState(0)
  const vp = useViewport()
  const [convite, setConvite] = useState(conviteDaUrl)
  // A dupla compara somente resultados liberados do Prédio.
  const [ultimo] = useState(() => cadastroCompleto() ? lerResultados()[0] ?? null : null)

  const ir = (t: Tela, rect: DOMRect | null = null, nasce = false) => {
    setOrigem(rect)
    setNascer(nasce)
    setTela(t)
  }

  useEffect(() => { if (UNI) somUni.preparar() }, [])

  // na tela inicial, o jogo já vai baixando (o "Começar" abre sem espera)
  useEffect(() => { if (tela === 'inicio') void (UNI ? carregarUni() : carregarAberturaRota()).catch(() => {}) }, [tela])

  // começar: guarda o nome (a única coisa pedida antes do jogo) e vai direto para o jogo
  const comecar = (g: GuiaId, nome: { primeiro: string; completo: string }, rect: DOMRect | null) => {
    audio.destravar() // dentro do toque: libera o áudio no iOS (a narração do jogo)
    // outra pessoa no mesmo aparelho: o cadastro do evento não pode vir com o contato de quem fez antes
    const outra = UNI && lerJogador().nomeCompleto?.toLowerCase() !== nome.completo.toLowerCase()
    salvarJogador({
      nome: nome.primeiro, nomeCompleto: nome.completo,
      ...(outra && { nascimento: undefined, idade: undefined, escolaridade: undefined, cidade: undefined, telefone: undefined, email: undefined, consentimento: undefined }),
    })
    try { localStorage.setItem(GUIA_SALVO, g) } catch { /* ok */ }
    setGuia(g)
    setSessao((x) => x + 1)
    ir('jogo', rect)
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
              som={UNI ? somUni : undefined}
              aoEntrar={() => {
                try { localStorage.setItem(CHAVE_VINHETA, '1') } catch { /* ok */ }
                if (UNI) somUni.tocar('revelar', { ganho: 0.55, atraso: 0.35 }) // o orbe nasce
                ir('inicio', null, true)
              }}
            />
          )}
          {tela === 'inicio' && (
            <BoasVindas
              guiaInicial={guia}
              nomeInicial={lerJogador().nomeCompleto ?? ''}
              aoComecar={comecar}
              aoResultados={lerHistorico().length > 0 ? () => ir('resultados') : undefined}
              origem={origem}
              nascer={nascer}
              dica={UNI ? 'É o nome que vai no seu resultado.' : undefined}
            />
          )}
          {tela === 'resultados' && (
            <Suspense fallback={<p role="status" className="grid h-full place-items-center">Abrindo seus resultados…</p>}>
              <Historico aoVoltar={() => ir('inicio')} aoJogar={() => ir('jogo')} rotuloJogar={UNI ? 'Fazer de novo' : undefined} />
            </Suspense>
          )}
          {tela === 'jogo' && (
            <Suspense fallback={<p role="status" className="grid h-full place-items-center">Abrindo o teste vocacional…</p>}>
              {UNI ? <TesteUni guia={guia} origem={origem} aoSair={() => ir('inicio')} /> : <AberturaRota guia={guia} origem={origem} aoSair={() => {
                if (previaRota()) {
                  const url = new URL(location.href)
                  url.searchParams.delete('rota')
                  url.searchParams.delete('altitude')
                  history.replaceState(history.state, '', url)
                }
                ir('inicio')
              }} />}
            </Suspense>
          )}
        </motion.div>
      </AnimatePresence>

      {/* convite de amigo: quem já jogou vê a dupla na hora; quem não jogou, um aviso no início */}
      {convite && ultimo && (
        <Suspense fallback={null}>
          <Dupla
            eu={{ nome: primeiroNomeSalvo() ?? 'Você', personagem: ultimo.personagem, respostas: ultimo.respostas, edicao: ultimo.edicao }}
            amigo={convite}
            rotuloFechar="Ver meus resultados"
            aoFechar={() => { setConvite(null); ir('resultados') }}
          />
        </Suspense>
      )}
      <AnimatePresence>
        {convite && !ultimo && tela === 'inicio' && (
          <motion.button
            type="button"
            className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+14px)] z-30 mx-auto max-w-[400px] border-[2.5px] border-[#07162f] bg-[#ffd23f] px-4 py-3 text-left text-[15px] font-[750] leading-snug text-[#07162f] shadow-[4px_5px_0_#000a]"
            initial={{ y: -30, opacity: 0, rotate: -2 }}
            animate={{ y: 0, opacity: 1, rotate: -1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 0.6, delay: 0.6 }}
            onClick={() => setConvite(null)}
          >
            <b className="font-[900] italic">{convite.nome} te chamou!</b> {UNI ? 'Faz o teste' : 'Joga'} até o fim pra ver a sintonia de vocês dois.
          </motion.button>
        )}
      </AnimatePresence>

      {/* celular deitado: não cabe orbe + conversa + teclado; pede para girar (a conversa continua por baixo) */}
      <AnimatePresence>
        {vp.deitado && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-fundo px-8 text-center"
            role="alert"
          >
            <motion.span
              animate={{ rotate: [90, 90, 0, 0] }}
              transition={{ duration: 2.2, times: [0, 0.3, 0.6, 1], repeat: Infinity, ease: 'easeInOut' }}
            >
              <Smartphone className="size-11 text-tinta" strokeWidth={1.5} />
            </motion.span>
            <p className="text-[17px] font-semibold">Gire o celular</p>
            <p className="-mt-2 text-[14px] text-tinta-2">O teste foi feito para o celular em pé.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
