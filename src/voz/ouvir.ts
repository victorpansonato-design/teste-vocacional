/**
 * Ouvir a resposta da pessoa, em qualquer aparelho. Dois motores, mesma interface:
 *
 *  - 'navegador' (Web Speech API): rápido e com texto parcial ao vivo. Só no Chrome/Edge (Android e
 *    computador), onde é confiável. No Android, o reconhecimento do sistema ocupa o microfone, então
 *    as ondas são animadas pelos eventos de fala (nível sintético) em vez do áudio real.
 *  - 'servidor': grava a fala (com detecção de início/fim), envia um WAV para /api/stt e recebe o texto.
 *    Usado no iPhone (o reconhecimento do Safari só funciona 1 vez por abertura do app — bug WebKit
 *    321436), Safari, Firefox, navegadores de app (Instagram, WhatsApp) e sempre que o 'navegador' falhar.
 *
 * Pesquisa completa: docs/pesquisa/microfone.md
 */
import { audio, audioSuportado } from './audio'

export type ResultadoEscuta =
  | { tipo: 'fala'; texto: string }
  | { tipo: 'silencio' }
  | { tipo: 'vazio' } // falou algo, mas não deu para entender (ruído, palavra cortada)
  | { tipo: 'negado' }
  | { tipo: 'erro'; erro: string }
  | { tipo: 'cancelado' }

export type Escuta = {
  promessa: Promise<ResultadoEscuta>
  cancelar(): void
  /** A pessoa tocou em "pronto": encerra a gravação agora em vez de esperar o silêncio. */
  concluir(): void
}

export type OpcoesEscuta = {
  silencioMs?: number
  /** Silêncio (ms) depois da fala que encerra a resposta. Mais longo onde as pessoas pausam (telefone, data). */
  fimSilencioMs?: number
  /** Qual pergunta está sendo respondida (o servidor usa para dar ao transcritor os termos esperados). */
  campo?: string
  aoComecarFala?: () => void
  aoParcial?: (t: string) => void
  /** Terminou de falar; o texto está sendo transcrito no servidor. */
  aoTranscrevendo?: () => void
}

// ───────────────────────── qual motor usar ─────────────────────────

type Reconhecimento = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  onspeechstart: (() => void) | null
  onaudiostart: (() => void) | null
  onsoundstart: (() => void) | null
}
const G = globalThis as unknown as { SpeechRecognition?: new () => Reconhecimento; webkitSpeechRecognition?: new () => Reconhecimento }
const Construtor = G.SpeechRecognition ?? G.webkitSpeechRecognition

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
const ehIOS = /iPad|iPhone|iPod/.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const ehAppEmbutido = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Snapchat|TikTok|musical_ly|Bytedance|; wv\)/i.test(ua)
const ehAndroid = /Android/i.test(ua)
const marcas = (typeof navigator !== 'undefined' ? (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands : undefined) ?? []
const ehChromeOuEdge = marcas.some((m) => /^(Google Chrome|Microsoft Edge)$/.test(m.brand))

const forcado = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('stt') : null
/**
 * CUSTO ZERO (decisão de 11/12/2026: a API é da empresa e não pode gastar): o padrão é o reconhecimento
 * GRÁTIS do navegador, só onde ele é confiável (Chrome/Edge no Android e no computador). No iPhone ele
 * falha a partir da 2ª resposta (bug WebKit 321436) e derruba o volume; lá e nos navegadores de app, a
 * conversa segue por texto. A transcrição paga no servidor só com ?stt=servidor (testes locais).
 */
const navegadorConfiavel = !!Construtor && ehChromeOuEdge && !ehIOS && !ehAppEmbutido
let motor: 'navegador' | 'servidor' | null = forcado === 'servidor' ? 'servidor' : navegadorConfiavel || (forcado === 'navegador' && Construtor) ? 'navegador' : null

/** Dá para responder falando: Web Audio, microfone, página segura e um motor de escuta sem custo. */
export const vozSuportada = audioSuportado && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext && motor !== null

export const motorDeEscuta = () => motor

// ───────────────────────── API pública ─────────────────────────

/**
 * Escuta uma resposta. Se o reconhecimento do navegador não funcionar aqui (ex.: Brave bloqueia), devolve
 * 'stt-indisponivel': a conversa avisa uma vez e segue por texto — nunca cai num serviço pago.
 */
export function escutar(opts: OpcoesEscuta = {}): Escuta {
  if (motor === 'servidor') return escutarServidor(opts)
  if (motor !== 'navegador' || !Construtor) {
    return { promessa: Promise.resolve({ tipo: 'erro', erro: 'stt-indisponivel' }), cancelar: () => {}, concluir: () => {} }
  }
  const atual = escutarNavegador(opts)
  const promessa = atual.promessa.then((r): ResultadoEscuta => {
    if (r.tipo !== 'erro' || !/^(network|service-not-allowed|audio-capture|language-not-supported|surdo|start)$/.test(r.erro)) return r
    motor = null
    return { tipo: 'erro', erro: 'stt-indisponivel' }
  })
  return { promessa, cancelar: () => atual.cancelar(), concluir: () => atual.concluir() }
}

// ───────────────────────── motor: navegador ─────────────────────────

function escutarNavegador(opts: OpcoesEscuta): Escuta {
  const rec = new Construtor!()
  rec.lang = 'pt-BR'
  rec.continuous = false
  rec.interimResults = true
  rec.maxAlternatives = 1

  let final = ''
  let parcial = ''
  let falou = false
  let comecou = false
  let resolvido = false
  let resolver!: (r: ResultadoEscuta) => void
  const promessa = new Promise<ResultadoEscuta>((r) => (resolver = r))
  // no computador dá para medir o microfone de verdade ao mesmo tempo; no Android, não (o sistema ocupa)
  const medirDeVerdade = !ehAndroid
  if (medirDeVerdade) void audio.abrirMicrofone()
  else audio.micSintetico = 0.05

  let decai = 0
  const pulso = (v: number) => {
    if (medirDeVerdade) return
    audio.micSintetico = Math.max(audio.micSintetico ?? 0, v)
    cancelAnimationFrame(decai)
    const cair = () => {
      if (audio.micSintetico === null) return
      audio.micSintetico = Math.max(falou ? 0.12 : 0.04, audio.micSintetico * 0.9)
      decai = requestAnimationFrame(cair)
    }
    decai = requestAnimationFrame(cair)
  }

  const encerrar = (r: ResultadoEscuta) => {
    if (resolvido) return
    resolvido = true
    clearTimeout(timer)
    clearTimeout(timerSurdo)
    cancelAnimationFrame(decai)
    audio.micSintetico = null
    audio.fecharMicrofone()
    resolver(r)
  }
  const timer = setTimeout(() => { if (!falou) { try { rec.abort() } catch { /* ok */ } encerrar({ tipo: 'silencio' }) } }, opts.silencioMs ?? 9000)
  // sessão "surda": começou e o microfone nunca abriu — troca de motor
  const timerSurdo = setTimeout(() => { if (!comecou) { try { rec.abort() } catch { /* ok */ } encerrar({ tipo: 'erro', erro: 'surdo' }) } }, 3500)

  rec.onaudiostart = () => { comecou = true }
  rec.onsoundstart = () => pulso(0.35)
  rec.onspeechstart = () => { falou = true; pulso(0.6); opts.aoComecarFala?.() }
  rec.onresult = (e) => {
    const antes = (final + parcial).length
    parcial = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) final += r[0].transcript
      else parcial += r[0].transcript
    }
    if (!falou) { falou = true; opts.aoComecarFala?.() }
    // cada pedaço novo de texto = um "pico" nas ondas
    pulso(Math.min(1, 0.45 + ((final + parcial).length - antes) * 0.06))
    opts.aoParcial?.((final + ' ' + parcial).trim())
  }
  rec.onerror = (e) => {
    if (e.error === 'not-allowed') encerrar({ tipo: 'negado' })
    else if (e.error === 'no-speech') encerrar({ tipo: 'silencio' })
    else if (e.error === 'aborted') encerrar({ tipo: 'cancelado' })
    else encerrar({ tipo: 'erro', erro: e.error })
  }
  rec.onend = () => {
    const texto = (final || parcial).trim()
    encerrar(texto ? { tipo: 'fala', texto } : falou ? { tipo: 'vazio' } : { tipo: 'silencio' })
  }
  try {
    rec.start()
  } catch {
    encerrar({ tipo: 'erro', erro: 'start' })
  }
  return {
    promessa,
    cancelar: () => { try { rec.abort() } catch { /* ok */ } encerrar({ tipo: 'cancelado' }) },
    concluir: () => { try { rec.stop() } catch { /* ok */ } },
  }
}

// ───────────────────────── motor: servidor (gravação + /api/stt) ─────────────────────────

const PROCESSADOR = `
class GravadorTV extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(2048); this.n = 0 }
  process(inputs) {
    const c = inputs[0] && inputs[0][0]
    if (c) for (let i = 0; i < c.length; i++) {
      this.buf[this.n++] = c[i]
      if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice(0)); this.n = 0 }
    }
    return true
  }
}
registerProcessor('gravador-tv', GravadorTV)`

let moduloCarregado: Promise<boolean> | null = null
function carregarModulo(ctx: AudioContext) {
  if (!ctx.audioWorklet) return Promise.resolve(false)
  moduloCarregado ??= ctx.audioWorklet
    .addModule(URL.createObjectURL(new Blob([PROCESSADOR], { type: 'application/javascript' })))
    .then(() => true, () => false)
  return moduloCarregado
}

/** Junta blocos de áudio, reduz para 16 kHz mono e empacota como WAV 16-bit. */
export function codificarWav(blocos: Float32Array[], taxaOrigem: number, taxa = 16000) {
  const total = blocos.reduce((s, b) => s + b.length, 0)
  const fator = taxaOrigem / taxa
  const n = Math.floor(total / fator)
  const pcm = new Int16Array(n)
  // reamostragem por média (filtro passa-baixa simples, sem serrilhado audível na voz)
  let bi = 0, off = 0
  const proxima = () => { const b = blocos[bi]; const v = b[off++]; if (off >= b.length) { bi++; off = 0 } return v }
  let acumulado = 0, usados = 0, alvo = fator
  for (let i = 0, lidos = 0; i < n && bi < blocos.length; ) {
    acumulado += proxima(); usados++; lidos++
    if (lidos >= alvo) {
      const v = Math.max(-1, Math.min(1, acumulado / usados))
      pcm[i++] = v < 0 ? v * 0x8000 : v * 0x7fff
      acumulado = 0; usados = 0; alvo += fator
    }
  }
  const buf = new ArrayBuffer(44 + pcm.byteLength)
  const v = new DataView(buf)
  const txt = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  txt(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); txt(8, 'WAVE')
  txt(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, taxa, true); v.setUint32(28, taxa * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  txt(36, 'data'); v.setUint32(40, pcm.byteLength, true)
  new Int16Array(buf, 44).set(pcm)
  return new Uint8Array(buf)
}

/**
 * Detector de fala por energia, com piso de ruído adaptativo.
 * Começa a "valer" após ~90 ms de voz; termina após `fimMs` de silêncio depois da fala (padrão 1,2 s:
 * pausas de respiração e de "pensar" não cortam a resposta). Sensível a microfones fracos (piso + 9 dB).
 */
export class DetectorFala {
  piso = -70
  private quadros = 0
  private vozSeguida = 0
  private silencioSeguido = 0
  falando = false
  falou = false
  msFalados = 0
  private msQuadro: number
  private fimMs: number
  constructor(msQuadro: number, fimMs = 1200) {
    this.msQuadro = msQuadro
    this.fimMs = fimMs
  }
  /** Devolve 'inicio' | 'fim' | null a cada quadro. */
  quadro(db: number): 'inicio' | 'fim' | null {
    this.quadros++
    // piso: segue o ruído para baixo na hora, e para cima devagar (~2 dB/s)
    if (this.quadros <= 3) this.piso = this.quadros === 1 ? db : Math.min(this.piso, db)
    else if (db < this.piso) this.piso = db
    else if (!this.falando) this.piso += (2 * this.msQuadro) / 1000
    const voz = db > Math.max(this.piso + 9, -62)
    if (voz) { this.vozSeguida++; this.silencioSeguido = 0 } else { this.vozSeguida = 0; this.silencioSeguido++ }
    if (this.falando) this.msFalados += this.msQuadro
    if (!this.falando && this.vozSeguida * this.msQuadro >= 90) {
      this.falando = true
      this.falou = true
      return 'inicio'
    }
    if (this.falando && this.silencioSeguido * this.msQuadro >= this.fimMs) {
      this.falando = false
      return 'fim'
    }
    return null
  }
}

function escutarServidor(opts: OpcoesEscuta): Escuta {
  let resolvido = false
  let concluirAgora: (() => void) | null = null
  let cancelarTudo: (() => void) | null = null
  let resolver!: (r: ResultadoEscuta) => void
  const promessa = new Promise<ResultadoEscuta>((r) => (resolver = r))
  const encerrar = (r: ResultadoEscuta) => {
    if (resolvido) return
    resolvido = true
    resolver(r)
  }

  void (async () => {
    const ctx = audio.preparar()
    if (!ctx) return encerrar({ tipo: 'erro', erro: 'microfone' })
    const stream = await audio.abrirMicrofone()
    if (resolvido) { audio.fecharMicrofone(); return }
    if (!stream || !audio.fonteMicrofone) {
      const permissao = await navigator.permissions?.query({ name: 'microphone' as PermissionName }).catch(() => null)
      return encerrar(permissao?.state === 'denied' ? { tipo: 'negado' } : { tipo: 'erro', erro: 'microfone' })
    }
    const taxa = ctx.sampleRate
    const blocos: Float32Array[] = []
    const preRolagem: Float32Array[] = []
    let gravando = false
    let fimDaFala = 0
    let tamanhoBloco = 2048
    const fimMs = opts.fimSilencioMs ?? 1200
    const detector = new DetectorFala((tamanhoBloco / taxa) * 1000, fimMs)

    const silencio = setTimeout(() => { if (!detector.falou) finalizar('silencio') }, opts.silencioMs ?? 9000)
    const limite = setTimeout(() => finalizar('fim'), 15000 + (opts.silencioMs ?? 9000))

    const receber = (b: Float32Array) => {
      if (resolvido) return
      tamanhoBloco = b.length
      let soma = 0
      for (let i = 0; i < b.length; i++) soma += b[i] * b[i]
      const db = 20 * Math.log10(Math.sqrt(soma / b.length) + 1e-9)
      const ev = detector.quadro(db)
      if (gravando) blocos.push(b)
      else { preRolagem.push(b); if (preRolagem.length > 12) preRolagem.shift() } // ~0,5 s antes da fala: não perde a 1ª sílaba
      if (ev === 'inicio') {
        if (!gravando) { gravando = true; blocos.push(...preRolagem); preRolagem.length = 0 }
        opts.aoComecarFala?.()
      }
      if (ev === 'fim') fimDaFala = blocos.length
      // terminou uma frase com fala suficiente: envia (frases muito curtas costumam ser ruído)
      if (ev === 'fim' && detector.msFalados >= 250) finalizar('fim')
      // máximo de 14 s de fala gravada
      if (gravando && blocos.length * (b.length / taxa) > 14) finalizar('fim')
    }

    // gravador: AudioWorklet (moderno) ou ScriptProcessor (navegadores antigos)
    let desligarGravador = () => {}
    const mudo = ctx.createGain()
    mudo.gain.value = 0
    mudo.connect(ctx.destination)
    if (await carregarModulo(ctx)) {
      const no = new AudioWorkletNode(ctx, 'gravador-tv', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' })
      no.port.onmessage = (e) => receber(e.data as Float32Array)
      audio.fonteMicrofone?.connect(no)
      no.connect(mudo)
      desligarGravador = () => { no.port.onmessage = null; try { no.disconnect() } catch { /* ok */ } }
    } else {
      const no = ctx.createScriptProcessor(2048, 1, 1)
      no.onaudioprocess = (e) => receber(new Float32Array(e.inputBuffer.getChannelData(0)))
      audio.fonteMicrofone?.connect(no)
      no.connect(mudo)
      desligarGravador = () => { no.onaudioprocess = null; try { no.disconnect() } catch { /* ok */ } }
    }

    let finalizado = false
    function finalizar(motivo: 'fim' | 'silencio' | 'cancelado') {
      if (finalizado) return
      finalizado = true
      clearTimeout(silencio)
      clearTimeout(limite)
      desligarGravador()
      try { mudo.disconnect() } catch { /* ok */ }
      audio.fecharMicrofone()
      if (motivo === 'cancelado') return encerrar({ tipo: 'cancelado' })
      if (motivo === 'silencio' || !detector.falou) return encerrar({ tipo: 'silencio' })
      // corta o silêncio do fim (mantém ~200 ms de folga)
      const folga = Math.ceil((0.2 * taxa) / tamanhoBloco)
      const ate = fimDaFala ? Math.min(blocos.length, fimDaFala - Math.floor(((fimMs / 1000) * taxa) / tamanhoBloco) + folga) : blocos.length
      const wav = codificarWav(blocos.slice(0, Math.max(1, ate)), taxa)
      opts.aoTranscrevendo?.()
      void transcreverNoServidor(wav, opts.campo).then(encerrar)
    }
    concluirAgora = () => finalizar(detector.falou ? 'fim' : 'silencio')
    cancelarTudo = () => finalizar('cancelado')
    if (resolvido) finalizar('cancelado')
  })().catch(() => { audio.fecharMicrofone(); encerrar({ tipo: 'erro', erro: 'gravador' }) })

  return {
    promessa,
    cancelar: () => { if (cancelarTudo) cancelarTudo(); else { encerrar({ tipo: 'cancelado' }); audio.fecharMicrofone() } },
    concluir: () => concluirAgora?.(),
  }
}

async function transcreverNoServidor(wav: Uint8Array, campo?: string): Promise<ResultadoEscuta> {
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 20000)
    try {
      const r = await fetch(`/api/stt${campo ? `?campo=${encodeURIComponent(campo)}` : ''}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav as BodyInit, signal: ctrl.signal })
      if (r.ok) {
        const { texto } = (await r.json()) as { texto: string }
        return texto?.trim() ? { tipo: 'fala', texto: texto.trim() } : { tipo: 'vazio' }
      }
      if (r.status < 500) return { tipo: 'erro', erro: `stt-${r.status}` }
      // 503: o servidor não tem transcrição configurada — insistir não adianta
      if (r.status === 503) return { tipo: 'erro', erro: 'stt-indisponivel' }
    } catch {
      /* rede caiu ou demorou: tenta mais uma vez */
    } finally {
      clearTimeout(t)
    }
  }
  return { tipo: 'erro', erro: 'stt' }
}
