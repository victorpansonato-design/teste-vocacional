type Efeito = 'selecao' | 'reacao' | 'portal' | 'resultado' | 'pixels'

interface SessaoSom {
  contexto: AudioContext
  saida: GainNode
  trilha: GainNode
  ruido: AudioBuffer
  inicio: number
  proximoPasso: number
}

const VOLUME = 0.75
const MEIO_TEMPO = 60 / 76 / 2
const ACORDES = [
  { baixo: 38, notas: [53, 57, 60, 64] }, // Dm9
  { baixo: 34, notas: [53, 57, 60, 62] }, // Bbmaj9
  { baixo: 41, notas: [52, 57, 60, 67] }, // Fmaj9
  { baixo: 36, notas: [52, 55, 57, 62] }, // C6/9
  { baixo: 43, notas: [53, 57, 58, 62] }, // Gm9
  { baixo: 33, notas: [55, 57, 62, 64] }, // A7sus4
]

// Cada entrada da melodia indica a subdivisão do compasso e a nota MIDI.
const PARTITURA = [
  { acorde: 0, melodia: [[2, 69], [4, 72], [7, 76]] },
  { acorde: 1, melodia: [[1, 77], [3, 76], [6, 72]] },
  { acorde: 2, melodia: [[2, 69], [3, 72], [5, 79]] },
  { acorde: 3, melodia: [[0, 76], [3, 74], [6, 67]] },
  { acorde: 0, melodia: [[1, 69], [3, 76], [6, 72]] },
  { acorde: 1, melodia: [[0, 74], [4, 77], [5, 81], [7, 77]] },
  { acorde: 2, melodia: [[2, 76], [5, 72], [7, 69]] },
  { acorde: 3, melodia: [[1, 67], [3, 69], [6, 74]] },
  { acorde: 4, melodia: [[0, 77], [3, 74], [6, 70]] },
  { acorde: 1, melodia: [[2, 69], [4, 72], [7, 74]] },
  { acorde: 2, melodia: [[1, 76], [3, 79], [5, 81], [7, 76]] },
  { acorde: 5, melodia: [[1, 74], [4, 69], [6, 64]] },
]

function frequencia(nota: number): number {
  return 440 * 2 ** ((nota - 69) / 12)
}

function envelope(volume: AudioParam, quando: number, duracao: number, pico: number, ataque: number): void {
  volume.setValueAtTime(0, quando)
  volume.linearRampToValueAtTime(pico, quando + ataque)
  volume.exponentialRampToValueAtTime(0.0001, quando + duracao)
}

function sintetizar(
  destino: GainNode, quando: number, duracao: number, pico: number,
  tipo: OscillatorType, hz: number, ataque = 0.012, hzFinal = hz,
): void {
  const contexto = destino.context
  const oscilador = contexto.createOscillator()
  const volume = contexto.createGain()

  oscilador.type = tipo
  oscilador.frequency.setValueAtTime(hz, quando)
  if (hzFinal !== hz) oscilador.frequency.exponentialRampToValueAtTime(hzFinal, quando + duracao * 0.65)
  envelope(volume.gain, quando, duracao, pico, ataque)

  oscilador.connect(volume)
  volume.connect(destino)
  oscilador.onended = () => {
    oscilador.disconnect()
    volume.disconnect()
  }
  oscilador.start(quando)
  oscilador.stop(quando + duracao)
}

function tecla(destino: GainNode, quando: number, nota: number, pico: number, duracao: number): void {
  const hz = frequencia(nota)
  sintetizar(destino, quando, duracao, pico, 'sine', hz, 0.022)
  sintetizar(destino, quando, duracao * 0.45, pico * 0.22, 'sine', hz * 2.006, 0.008)
}

function criarRuido(contexto: AudioContext): AudioBuffer {
  const buffer = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * 0.25), contexto.sampleRate)
  const dados = buffer.getChannelData(0)
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1
  return buffer
}

function percussao(
  sessao: SessaoSom, quando: number, duracao: number, pico: number, centro: number,
): void {
  const { contexto, trilha, ruido } = sessao
  const fonte = contexto.createBufferSource()
  const filtro = contexto.createBiquadFilter()
  const volume = contexto.createGain()

  fonte.buffer = ruido
  filtro.type = 'bandpass'
  filtro.frequency.value = centro
  filtro.Q.value = 0.7
  envelope(volume.gain, quando, duracao, pico, 0.003)

  fonte.connect(filtro)
  filtro.connect(volume)
  volume.connect(trilha)
  fonte.onended = () => {
    fonte.disconnect()
    filtro.disconnect()
    volume.disconnect()
  }
  fonte.start(quando, Math.random() * 0.07, duracao)
}

function tocarPasso(sessao: SessaoSom, indice: number, quando: number): void {
  const { trilha } = sessao
  const compasso = Math.floor(indice / 8) % PARTITURA.length
  const passo = indice % 8
  const { acorde, melodia } = PARTITURA[compasso]
  const { baixo, notas } = ACORDES[acorde]

  if (passo === 0 || (passo === 5 && compasso % 2 === 1)) {
    notas.forEach((nota, i) => {
      tecla(trilha, quando + i * 0.028, nota, passo === 0 ? 0.05 : 0.027, passo === 0 ? 1.9 : 0.8)
    })
  }

  for (const [entrada, nota] of melodia) {
    if (passo === entrada) {
      tecla(trilha, quando, nota, 0.067, 0.93)
      tecla(trilha, quando + MEIO_TEMPO * 0.76, nota, 0.017, 0.62)
    }
  }

  if (passo === 0 || passo === 4 || (passo === 7 && compasso % 2 === 1)) {
    sintetizar(trilha, quando + 0.02, passo === 0 ? 0.91 : 0.47, 0.145, 'triangle', frequencia(baixo), 0.028)
  }

  if (passo === 0 || passo === (compasso % 2 === 0 ? 3 : 4) || (passo === 7 && compasso % 4 === 2)) {
    sintetizar(trilha, quando, 0.28, 0.3, 'sine', 125, 0.006, 44)
  }

  if (passo === 2 || passo === 6) {
    percussao(sessao, quando + 0.018, 0.15, 0.26, 1650)
    sintetizar(trilha, quando + 0.018, 0.09, 0.085, 'triangle', 172, 0.006, 125)
  }

  if (passo !== 0) percussao(sessao, quando, passo === 7 ? 0.1 : 0.055, passo % 2 === 0 ? 0.08 : 0.12, 6400)
}

function agendarTrilha(sessao: SessaoSom): void {
  if (sessao.contexto.state !== 'running') return

  const agora = sessao.contexto.currentTime
  const passoAtual = Math.floor((agora - sessao.inicio) / MEIO_TEMPO)
  sessao.proximoPasso = Math.max(sessao.proximoPasso, passoAtual)

  // A subdivisão ímpar cai um pouco depois da metade para dar balanço à batida.
  while (true) {
    const passo = sessao.proximoPasso
    const balanco = passo % 2 === 1 ? 0.045 : 0
    const quando = sessao.inicio + passo * MEIO_TEMPO + balanco
    if (quando > agora + 0.2) return
    if (quando >= agora - 0.025) tocarPasso(sessao, passo, Math.max(quando, agora + 0.005))
    sessao.proximoPasso++
  }
}

export function criarSomRota() {
  let mudo = false
  let sessao: SessaoSom | undefined
  let intervalo: number | undefined

  function iniciar(atrasoDaTrilha = 0): void {
    if (typeof window === 'undefined') return

    if (sessao && sessao.contexto.state !== 'closed') {
      if (sessao.contexto.state !== 'running') void sessao.contexto.resume().catch(() => {})
      return
    }

    encerrar()
    const janela = window as Window & { webkitAudioContext?: typeof AudioContext }
    const Contexto = window.AudioContext ?? janela.webkitAudioContext
    if (!Contexto) return

    let contexto: AudioContext
    try {
      contexto = new Contexto()
    } catch {
      return
    }

    // O chamador deve disparar iniciar() diretamente no gesto, antes de qualquer await.
    if (contexto.state !== 'running') void contexto.resume().catch(() => {})

    const saida = contexto.createGain()
    saida.gain.value = mudo ? 0 : VOLUME
    saida.connect(contexto.destination)

    const trilha = contexto.createGain()
    trilha.gain.value = 0.64
    trilha.connect(saida)

    const atual = {
      contexto, saida, trilha, ruido: criarRuido(contexto),
      inicio: contexto.currentTime + 0.085 + atrasoDaTrilha, proximoPasso: 1,
    }
    sessao = atual
    tocarPasso(atual, 0, atual.inicio)
    intervalo = window.setInterval(() => agendarTrilha(atual), 50)
  }

  function mutar(novoMudo: boolean): void {
    mudo = novoMudo
    if (!sessao || sessao.contexto.state === 'closed') return

    const volume = sessao.saida.gain
    const agora = sessao.contexto.currentTime
    volume.cancelScheduledValues(agora)
    volume.setTargetAtTime(mudo ? 0 : VOLUME, agora, 0.012)
  }

  function tocar(efeito: Efeito): void {
    const atual = sessao
    if (!atual || mudo) return

    const { contexto, saida } = atual
    // Aceita o efeito do primeiro toque enquanto o contexto está sendo ativado.
    const ativando = contexto.state === 'suspended' && contexto.currentTime === 0
    if (contexto.state !== 'running' && !ativando) return
    const quando = contexto.currentTime + 0.012

    switch (efeito) {
      case 'pixels':
        ;[0, 0.09, 0.18, 0.28, 0.39].forEach((atraso, i) => {
          percussao(atual, quando + atraso, 0.12, 0.21 + i * 0.016, 670 + i * 380)
          sintetizar(saida, quando + atraso, 0.088, 0.055, 'triangle', 190 + i * 75, 0.004)
        })
        sintetizar(saida, quando + 0.49, 0.27, 0.14, 'sine', 138, 0.012, 57)
        tecla(saida, quando + 0.63, 74, 0.1, 0.36)
        break
      case 'selecao':
        tecla(saida, quando, 76, 0.14, 0.19)
        break
      case 'reacao':
        tecla(saida, quando, 72, 0.105, 0.25)
        tecla(saida, quando + 0.07, 77, 0.09, 0.37)
        break
      case 'portal':
        sintetizar(saida, quando, 0.72, 0.09, 'sine', 110, 0.19, 330)
        tecla(saida, quando + 0.17, 69, 0.1, 0.59)
        tecla(saida, quando + 0.28, 74, 0.09, 0.62)
        tecla(saida, quando + 0.4, 81, 0.075, 0.67)
        break
      case 'resultado':
        tecla(saida, quando, 53, 0.14, 1.25)
        tecla(saida, quando + 0.09, 60, 0.135, 1.25)
        tecla(saida, quando + 0.18, 69, 0.12, 1.29)
        tecla(saida, quando + 0.27, 76, 0.1, 1.43)
        tecla(saida, quando + 0.39, 77, 0.09, 1.55)
        break
    }
  }

  function encerrar(): void {
    if (intervalo !== undefined) {
      window.clearInterval(intervalo)
      intervalo = undefined
    }
    if (!sessao) return

    const { contexto, saida, trilha } = sessao
    sessao = undefined
    trilha.disconnect()
    saida.disconnect()
    if (contexto.state !== 'closed') void contexto.close().catch(() => {})
  }

  return { iniciar, mutar, tocar, encerrar }
}
