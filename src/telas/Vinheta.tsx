/**
 * Vinheta de abertura (só na primeira visita; force com ?vinheta na URL).
 *
 *  0. Entrada: logo grande no centro + "Toque para começar". O toque é obrigatório
 *     para o navegador liberar o som (iOS/Chrome), e vira o "press start" do jogo.
 *  1. Trailer: a logo vai para o canto; cursos piscam num ritmo que acelera,
 *     cada um com um impacto, sobre um riser que sobe a tensão.               ~1,7 s
 *  2. Corte seco (silêncio) e letreiro: TESTE entra da esquerda e VOCACIONAL da
 *     direita, em branco, ocupando a largura útil — cada um com um impacto grave.
 *  3. Transformação (sozinha, ou antes se tocar): TESTE sai pela esquerda,
 *     VOCACIONAL pela direita (whoosh), a logo encolhe para o tamanho da próxima
 *     tela e o Theo nasce como uma bolinha que cresce (lá na tela de escolha).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { TextShimmer } from '@/components/ui/text-shimmer'
import { audio } from '@/voz/audio'
import type { SomVinheta } from '@/uni/som'
import logo from '@/assets/logo-grupo-anchieta.png'

// Cursos do trailer (ajustar para a lista oficial da UniAnchieta)
const CURSOS = [
  'Direito', 'Psicologia', 'Design', 'Engenharia', 'Enfermagem', 'Arquitetura', 'Publicidade', 'Nutrição',
  'Pedagogia', 'Administração', 'Fisioterapia', 'Computação', 'Biomedicina', 'Educação Física', 'Farmácia',
]
// ritmo de trailer: cada palavra fica menos tempo que a anterior
const DURACOES = CURSOS.map((_, i) => Math.max(58, Math.round(250 * Math.pow(0.84, i))))
const INICIO_TRAILER = 650 // dá tempo da logo ir para o canto
const FIM_TRAILER = INICIO_TRAILER + DURACOES.reduce((a, b) => a + b, 0)
const SEGURA_LETREIRO = 1700 // quanto tempo o letreiro fica parado antes de se transformar

const MARGEM = 20 // mesma margem lateral do app (px-5)
const ESPACAMENTO = { teste: -0.045, voc: -0.035 } // tracking em em
const ALTURA_LINHA = 0.8 // em — caixa colada nas maiúsculas
const LOGO_GRANDE = 56 // altura da logo na vinheta (a tela seguinte usa 40)

type Fase = 'portao' | 'trailer' | 'corte' | 'letreiro' | 'saindo'

/** Mede a largura do texto em Inter 800 a 100px, para calcular o tamanho que preenche a largura útil. */
function medir(texto: string, tracking: number) {
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = '800 100px Inter'
  return ctx.measureText(texto).width + tracking * 100 * (texto.length - 1)
}

export function Vinheta({ aoEntrar, som = audio }: { aoEntrar: () => void; /** Quem toca a vinheta (padrão: o motor de áudio). */ som?: SomVinheta }) {
  const reduzir = useReducedMotion()
  const [fase, setFase] = useState<Fase>('portao')
  const [palavra, setPalavra] = useState(-1)
  const [{ w, h }] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  const [fonte, setFonte] = useState<{ teste: number; voc: number } | null>(null)
  const toque = useMemo(() => window.matchMedia('(pointer: coarse)').matches, [])
  const timers = useRef<number[]>([])
  const depois = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  // tamanhos exatos para as palavras ocuparem a largura útil sem cortar
  useEffect(() => {
    document.fonts.load('800 100px Inter').then(() => {
      const util = Math.min(w, 480) - MARGEM * 2
      setFonte({
        teste: (util / medir('TESTE', ESPACAMENTO.teste)) * 100,
        voc: (util / medir('VOCACIONAL', ESPACAMENTO.voc)) * 100,
      })
    })
  }, [w])

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    som.pararRiser()
  }, [som])

  const saiu = useRef(false)
  const sair = () => {
    // toques seguidos / dois dedos no letreiro: sai uma vez só
    if (saiu.current) return
    saiu.current = true
    timers.current.forEach(clearTimeout)
    som.pararRiser()
    som.whoosh()
    navigator.vibrate?.(14)
    setFase('saindo')
    aoEntrar()
  }

  const comecou = useRef(false)
  const tocar = () => {
    if (fase === 'portao') {
      if (comecou.current) return
      comecou.current = true
      return comecar()
    }
    if (fase === 'letreiro') return sair()
  }

  // ── linha do tempo, a partir do toque ──
  const comecar = () => {
    som.destravar()
    som.inicio?.()
    navigator.vibrate?.(10)
    if (reduzir) {
      setFase('letreiro')
      som.slam()
      depois(SEGURA_LETREIRO, sair)
      return
    }
    setFase('trailer')
    depois(INICIO_TRAILER - 120, () => som.riser((FIM_TRAILER - INICIO_TRAILER + 120) / 1000))
    let t = INICIO_TRAILER
    CURSOS.forEach((_, i) => {
      depois(t, () => {
        setPalavra(i)
        som.impacto(i / CURSOS.length, 1 + i * 0.035)
      })
      t += DURACOES[i]
    })
    depois(FIM_TRAILER, () => { setFase('corte'); som.pararRiser() })
    depois(FIM_TRAILER + 200, () => setFase('letreiro'))
    depois(FIM_TRAILER + 200 + 210, () => { som.slam(1); navigator.vibrate?.(12) })
    depois(FIM_TRAILER + 200 + 290, () => som.slam(1.32))
    depois(FIM_TRAILER + 200 + SEGURA_LETREIRO, sair)
  }

  const letreiro = fase === 'letreiro'
  const saindo = fase === 'saindo'

  // ── geometria ──
  const esquerda = (w - Math.min(w, 480)) / 2 + MARGEM
  const altTeste = fonte ? fonte.teste * ALTURA_LINHA : 0
  const altVoc = fonte ? fonte.voc * ALTURA_LINHA : 0
  const vao = w * 0.035
  const topoTeste = h * 0.46 - (altTeste + vao + altVoc) / 2
  const topoVoc = topoTeste + altTeste + vao
  const molaEntrada = { type: 'spring' as const, bounce: 0.26, duration: 0.85 }
  const saidaPalavra = { duration: 0.6, ease: [0.55, 0, 0.75, 0.25] as const } // acelera para fora da tela

  // logo: no portão fica grande e centralizada; depois vai para o canto; ao sair encolhe para 40px
  const logoW = LOGO_GRANDE * (829 / 301)
  const logoPos = fase === 'portao'
    ? { x: w / 2 - (logoW * 1.25) / 2 - esquerda, y: h * 0.44 - (LOGO_GRANDE * 1.25) / 2 - 16, scale: 1.25 }
    : { x: 0, y: 0, scale: saindo ? 40 / LOGO_GRANDE : 1 }

  return (
    <motion.main
      className="fixed inset-0 overflow-hidden select-none"
      onPointerDown={tocar}
      // o iPhone só libera o som no FIM do toque: destrava de novo aqui (não custa nada se já estiver)
      onClick={() => som.destravar()}
      initial={{ backgroundColor: 'rgba(12,12,12,1)' }}
      animate={{ backgroundColor: saindo ? 'rgba(32,32,32,0)' : 'rgba(12,12,12,1)' }}
      transition={{ duration: 0.6 }}
      aria-label="Teste Vocacional. Toque para começar."
      role="button"
    >
      {/* logo Grupo Anchieta */}
      <motion.img
        src={logo}
        alt="Grupo Anchieta"
        className="absolute w-auto origin-top-left"
        style={{ left: esquerda, top: 'calc(env(safe-area-inset-top) + 16px)', height: LOGO_GRANDE }}
        initial={{ opacity: 0, ...logoPos, scale: 1.15 }}
        animate={{ opacity: 1, ...logoPos }}
        transition={{ type: 'spring', bounce: 0.15, duration: fase === 'portao' ? 1.2 : 0.8 }}
      />

      {/* 1. trailer de cursos */}
      <AnimatePresence>
        {fase === 'trailer' && (
          <motion.div className="absolute inset-0 grid place-items-center" exit={{ opacity: 0, transition: { duration: 0.05 } }}>
            {palavra >= 0 && (
              <motion.span
                key={palavra}
                initial={{ opacity: 0, scale: 1.08, filter: 'blur(6px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: Math.min(0.14, DURACOES[palavra] / 1000) }}
                className="px-5 text-center text-[clamp(34px,11.5vw,64px)] leading-none font-extrabold tracking-[-0.035em] text-tinta"
              >
                {CURSOS[palavra]}
              </motion.span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. letreiro: entra pelos lados, sai pelos lados */}
      {fonte && (
        <>
          <motion.div
            className="absolute font-extrabold whitespace-nowrap text-white"
            style={{ left: esquerda, top: topoTeste, fontSize: fonte.teste, lineHeight: ALTURA_LINHA, letterSpacing: `${ESPACAMENTO.teste}em` }}
            initial={{ x: -w * 1.2 }}
            animate={{ x: letreiro ? 0 : -w * 1.2 }}
            transition={saindo ? saidaPalavra : molaEntrada}
          >
            TESTE
          </motion.div>
          <motion.div
            className="absolute font-extrabold whitespace-nowrap text-white"
            style={{ left: esquerda, top: topoVoc, fontSize: fonte.voc, lineHeight: ALTURA_LINHA, letterSpacing: `${ESPACAMENTO.voc}em` }}
            initial={{ x: w * 1.2 }}
            animate={{ x: letreiro ? 0 : w * 1.2 }}
            transition={saindo ? { ...saidaPalavra, delay: 0.04 } : { ...molaEntrada, delay: 0.07 }}
          >
            VOCACIONAL
          </motion.div>
        </>
      )}

      {/* chamada do portão */}
      <AnimatePresence>
        {fase === 'portao' && (
          <motion.div
            className="absolute inset-x-0 flex justify-center"
            style={{ bottom: 'calc(env(safe-area-inset-bottom) + 56px)' }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <TextShimmer as="span" duration={2.2} className="text-[15px] font-medium tracking-[0.02em] [--base-color:#6b6b6b] [--base-gradient-color:#f5f5f5]">
              {toque ? 'Toque para começar' : 'Clique para começar'}
            </TextShimmer>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  )
}
