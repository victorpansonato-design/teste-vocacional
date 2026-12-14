/**
 * Motor de áudio: toca as falas do guia e mede o volume em tempo real (voz do guia e microfone)
 * para o orbe e as ondas reagirem.
 *
 * Decisões (ver docs/pesquisa/microfone.md):
 *  - A voz toca por AudioBuffer (fetch + decode), não por <audio>: no iPhone, <audio> fora de um toque
 *    pode ser bloqueado, e misturar <audio> com microfone dispara bugs do WebKit.
 *  - O microfone só fica aberto ENQUANTO a pessoa responde (half-duplex). No iPhone, microfone aberto
 *    joga o som para "volume de ligação"; fechando, a voz do guia volta ao volume normal.
 */

type Fonte = 'guia' | 'microfone' | 'nenhuma'

/** Atraso proposital da voz (ms): dá "visão do futuro" ao orbe. Abaixo de ~80 ms ninguém percebe. */
const ATRASO_VOZ_MS = 70
/** Quanto antes do som o nível é entregue ao orbe (mola + quadro de tela). */
const ANTECIPACAO_MS = 60

type SessaoAudio = { type: string }
const sessaoAudio = () => (navigator as Navigator & { audioSession?: SessaoAudio }).audioSession
const ContextoAudio = typeof window === 'undefined' ? undefined :
  window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
export const audioSuportado = typeof ContextoAudio === 'function'

class MotorAudio {
  private ctx: AudioContext | null = null
  private analisadorGuia: AnalyserNode | null = null
  private analisadorMic: AnalyserNode | null = null
  private atrasoVoz: DelayNode | null = null
  // ramo da "sílaba": só a faixa das vogais (onde mora o ritmo da fala), sem os chiados de s/x/f
  private filtroSilaba: BiquadFilterNode | null = null
  private analisadorSilaba: AnalyserNode | null = null
  private bufferSilaba = new Float32Array(512)
  private pico = -30 // pico recente (dB) da voz: o nível é medido relativo a ele
  private ultimaMedida = 0
  // histórico curto para atrasar o visual na mesma medida que o som demora a sair do alto-falante
  private historico: { t: number; v: number }[] = []
  private micStream: MediaStream | null = null
  private micFonte: MediaStreamAudioSourceNode | null = null
  private atual: { fonte: AudioBufferSourceNode; encerrar: () => void } | null = null
  private buffer = new Float32Array(1024)
  private decodificados = new Map<string, Promise<AudioBuffer | null>>()
  private destravado = false
  fonte: Fonte = 'nenhuma'
  /** Chamado quando o áudio travou (iPhone "interrompido" após ligação/Siri) e só um toque destrava. */
  aoPrecisarDeToque: (() => void) | null = null
  /** O áudio voltou a rodar (depois de uma interrupção). */
  aoRetomar: (() => void) | null = null

  /**
   * Cria o AudioContext (pausado) antes de qualquer toque. Criar trava a tela por ~180 ms no Windows
   * (inicializa o dispositivo de som), então fazemos isso no carregamento, nunca numa transição.
   */
  preparar() {
    if (!this.ctx) {
      if (!ContextoAudio) return null
      try { this.ctx = new ContextoAudio({ latencyHint: 'interactive' }) } catch { return null }
      this.analisadorGuia = this.ctx.createAnalyser()
      this.analisadorGuia.fftSize = 1024
      this.analisadorGuia.smoothingTimeConstant = 0.2
      // A voz sai 70 ms atrasada (imperceptível). Assim a medição "ouve" cada sílaba antes do
      // alto-falante e o orbe chega ao pico exatamente quando o som sai — sem parecer atrasado.
      this.atrasoVoz = this.ctx.createDelay(0.5)
      this.atrasoVoz.delayTime.value = ATRASO_VOZ_MS / 1000
      this.analisadorGuia.connect(this.atrasoVoz)
      this.atrasoVoz.connect(this.ctx.destination)
      this.filtroSilaba = this.ctx.createBiquadFilter()
      this.filtroSilaba.type = 'bandpass'
      this.filtroSilaba.frequency.value = 900
      this.filtroSilaba.Q.value = 0.6
      this.analisadorSilaba = this.ctx.createAnalyser()
      this.analisadorSilaba.fftSize = 512 // janela de ~12 ms: cada sílaba aparece separada
      this.filtroSilaba.connect(this.analisadorSilaba) // não vai para a saída: só medição
      this.analisadorMic = this.ctx.createAnalyser()
      this.analisadorMic.fftSize = 1024
      this.analisadorMic.smoothingTimeConstant = 0.3
      // voltou para a aba (ou terminou a ligação): tenta retomar o áudio
      const retomar = () => { if (!document.hidden && this.ctx && this.ctx.state !== 'running' && this.destravado) void this.ctx.resume().catch(() => {}) }
      document.addEventListener('visibilitychange', retomar)
      window.addEventListener('focus', retomar)
      // o áudio voltou sozinho (ou pelo toque): some o aviso "toque para continuar"
      this.ctx.addEventListener('statechange', () => { if (this.ctx?.state === 'running') this.aoRetomar?.() })
    }
    return this.ctx
  }

  /**
   * Chamado DENTRO de um toque: despausa o áudio e toca um silêncio de 1 amostra (exigência do iPhone).
   * Também pede ao iPhone para tocar mesmo com a chave do silencioso ligada (a pessoa escolheu voz).
   */
  destravar() {
    const ctx = this.preparar()
    if (!ctx) return null
    try { const s = sessaoAudio(); if (s && !this.micStream) s.type = 'playback' } catch { /* sem suporte */ }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    if (!this.destravado) {
      try {
        const s = ctx.createBufferSource()
        s.buffer = ctx.createBuffer(1, 1, 22050)
        s.connect(ctx.destination)
        s.start(0)
      } catch { /* ok */ }
    }
    this.destravado = true
    // falas que estavam esperando este toque voltam a tocar
    const fila = this.esperandoToque.splice(0)
    if (fila.length) void ctx.resume().catch(() => {}).finally(() => fila.forEach((f) => f()))
    return ctx
  }

  private esperandoToque: (() => void)[] = []

  get contexto() {
    return this.ctx
  }

  /**
   * Garante o áudio rodando antes de tocar. Se o sistema "prendeu" o áudio (iPhone após ligação, Siri,
   * outra aba), avisa a UI e ESPERA o toque da pessoa — a fala não é pulada em silêncio.
   */
  private async garantirRodando() {
    const ctx = this.preparar()
    if (!ctx) return false
    if (ctx.state === 'running') return true
    await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1200))])
    if ((ctx.state as string) === 'running') return true
    if (!this.aoPrecisarDeToque) return false
    this.aoPrecisarDeToque()
    await new Promise<void>((ok) => this.esperandoToque.push(ok))
    return (ctx.state as string) === 'running'
  }

  /** Baixa (com cache do navegador) sem decodificar: deixa a próxima fala pronta para sair na hora. */
  preCarregar(url: string) {
    return fetch(url, { priority: 'low' } as RequestInit).then(() => undefined, () => undefined)
  }

  private decodificar(dados: ArrayBuffer) {
    const ctx = this.preparar()
    if (!ctx) return Promise.resolve(null)
    return new Promise<AudioBuffer | null>((ok) => {
      // forma com callbacks: funciona também em Safari antigo
      try {
        const p = ctx.decodeAudioData(dados, (b) => ok(b), () => ok(null)) as Promise<AudioBuffer> | undefined
        p?.catch?.(() => ok(null))
      } catch { ok(null) }
    })
  }

  /** Arquivo → AudioBuffer (decodificado uma vez; as últimas 40 falas ficam na memória). */
  carregar(url: string) {
    if (!audioSuportado) return Promise.resolve(null)
    let p = this.decodificados.get(url)
    if (!p) {
      p = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? this.decodificar(b) : null)).catch(() => null)
      this.decodificados.set(url, p)
      if (this.decodificados.size > 40) this.decodificados.delete(this.decodificados.keys().next().value!)
      void p.then((b) => { if (!b) this.decodificados.delete(url) })
    }
    return p
  }

  /** Fala dinâmica que veio do servidor em base64. */
  carregarBase64(b64: string) {
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return this.decodificar(bytes.buffer)
  }

  /**
   * Toca uma fala. `aoProgresso` recebe 0..1 e o tempo (ms) do que JÁ SAIU no alto-falante, para a
   * legenda andar junto com o som. Devolve false se não deu para tocar (aí a UI só mostra a legenda).
   */
  async tocar(origem: string | AudioBuffer, aoProgresso?: (p: number, ms: number) => void): Promise<boolean> {
    this.parar()
    const buf = typeof origem === 'string' ? await this.carregar(origem) : origem
    if (!buf || !(await this.garantirRodando())) return false
    const ctx = this.ctx!
    this.parar()
    return new Promise<boolean>((resolve) => {
      const fonte = ctx.createBufferSource()
      fonte.buffer = buf
      fonte.connect(this.analisadorGuia!)
      fonte.connect(this.filtroSilaba!)
      const inicio = ctx.currentTime + 0.03
      fonte.start(inicio)
      this.fonte = 'guia'
      const duracao = buf.duration * 1000
      let raf = 0
      const tick = () => {
        const saida = ((ctx.outputLatency || 0) + (ctx.baseLatency || 0)) * 1000
        const ms = Math.max(0, (ctx.currentTime - inicio) * 1000 - ATRASO_VOZ_MS - saida)
        aoProgresso?.(Math.min(1, ms / duracao), ms)
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
      let encerrado = false
      const encerrar = () => {
        if (encerrado) return
        encerrado = true
        cancelAnimationFrame(raf)
        clearInterval(seguranca)
        aoProgresso?.(1, Infinity)
        // o finalzinho ainda está saindo pelo atraso da voz: desliga depois dele
        setTimeout(() => { try { fonte.disconnect() } catch { /* ok */ } }, ATRASO_VOZ_MS + 80)
        if (this.atual?.fonte === fonte) { this.atual = null; this.fonte = 'nenhuma' }
        resolve(true)
      }
      fonte.onended = encerrar
      this.atual = { fonte, encerrar }
      // Rede de segurança pelo relógio DO ÁUDIO (não o da parede): se o celular bloqueou a tela, veio
      // uma ligação ou trocou de app, o áudio pausa e o relógio para junto — a fala continua de onde
      // parou na volta, em vez de ser dada como falada. Se o sistema não devolver o áudio sozinho
      // (iPhone exige um toque), pede o toque.
      let parado = 0
      const seguranca = setInterval(() => {
        if (ctx.state === 'running') {
          parado = 0
          if (ctx.currentTime > inicio + buf.duration + 1.5) encerrar()
        } else if (!document.hidden && ++parado >= 3) {
          void ctx.resume().catch(() => {})
          if (parado === 3) this.aoPrecisarDeToque?.()
        }
      }, 500)
    })
  }

  /** Interrompe a fala atual (ex.: tocou na tela para pular). */
  parar() {
    const a = this.atual
    if (a) {
      this.atual = null
      try { a.fonte.stop() } catch { /* já parou */ }
      a.encerrar()
    }
    if (this.fonte === 'guia') this.fonte = 'nenhuma'
  }

  // ───────────── microfone ─────────────

  /** Pede a permissão no toque de "Começar" e já fecha (o microfone só abre quando for a vez da pessoa). */
  async pedirPermissaoMicrofone(): Promise<'ok' | 'negado' | 'indisponivel'> {
    if (!navigator.mediaDevices?.getUserMedia) return 'indisponivel'
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      s.getTracks().forEach((t) => t.stop())
      this.voltarSessaoTocar()
      return 'ok'
    } catch (e) {
      const nome = (e as DOMException)?.name
      return nome === 'NotAllowedError' || nome === 'SecurityError' ? 'negado' : 'indisponivel'
    }
  }

  /** Abre o microfone para ouvir uma resposta e liga ao medidor (ondas e orbe). */
  async abrirMicrofone(): Promise<MediaStream | null> {
    const ctx = this.preparar()
    if (!ctx) return null
    if (this.micStream) return this.micStream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      })
      if (ctx.state !== 'running') await ctx.resume().catch(() => {})
      this.micStream = stream
      this.micFonte = ctx.createMediaStreamSource(stream)
      this.micFonte.connect(this.analisadorMic!) // não vai para a saída: sem eco
      return stream
    } catch {
      return null
    }
  }

  /** Fonte do microfone no grafo (o gravador se liga nela). */
  get fonteMicrofone() {
    return this.micFonte
  }

  /** Fecha o microfone (no iPhone, isso devolve o volume normal à voz do guia). */
  fecharMicrofone() {
    try { this.micFonte?.disconnect() } catch { /* ok */ }
    this.micFonte = null
    this.micStream?.getTracks().forEach((t) => t.stop())
    this.micStream = null
    this.voltarSessaoTocar()
  }

  private voltarSessaoTocar() {
    try { const s = sessaoAudio(); if (s) s.type = 'playback' } catch { /* ok */ }
  }

  /** Nível "sintético" do microfone (Android: o reconhecimento do sistema ocupa o mic; ver ouvir.ts). */
  micSintetico: number | null = null

  /**
   * Volume 0..1 da voz do guia, no ritmo das sílabas (ou o simulado quando não há arquivo de áudio).
   * Medido na faixa das vogais e relativo ao pico recente (faixa de 22 dB): entre uma sílaba e outra
   * o nível cai de verdade, então o orbe pulsa sílaba a sílaba em vez de ficar "inflado".
   * Calibrado nas falas reais (scripts de medição): ~3 batidas por segundo de voz, sem saturar.
   */
  nivelGuia() {
    if (this.fonte !== 'guia') { this.historico.length = 0; return this.simulado }
    const a = this.analisadorSilaba
    if (!a) return 0
    const agora = performance.now()
    const dt = this.ultimaMedida ? Math.min(0.1, (agora - this.ultimaMedida) / 1000) : 0
    // vários orbes podem perguntar no mesmo quadro: mede uma vez só
    if (dt > 0.002 || !this.historico.length) {
      this.ultimaMedida = agora
      a.getFloatTimeDomainData(this.bufferSilaba)
      let soma = 0
      for (let i = 0; i < this.bufferSilaba.length; i++) soma += this.bufferSilaba[i] * this.bufferSilaba[i]
      const db = 20 * Math.log10(Math.sqrt(soma / this.bufferSilaba.length) + 1e-9)
      this.pico = db > this.pico ? db : Math.max(-40, this.pico - 4 * dt) // esquece devagar (4 dB/s)
      const FAIXA = 22
      let x = Math.min(1, Math.max(0, (db - (this.pico - FAIXA)) / FAIXA))
      x = x * x * (3 - 2 * x) // expande: vales mais fundos, picos mais nítidos
      this.historico.push({ t: agora, v: x })
      while (this.historico.length > 2 && agora - this.historico[0].t > 400) this.historico.shift()
    }
    // O analisador "ouve" antes do alto-falante (latência de saída; em fone Bluetooth passa de 150 ms).
    // Atrasamos o visual na mesma medida, descontando ~1 quadro de tela, para boca e luz baterem juntas.
    const ctx = this.ctx!
    // Com o atraso proposital da voz, a medição chega ATRASO_VOZ_MS + latência antes do som. Seguramos o
    // visual só o suficiente para sobrar ANTECIPACAO_MS: o tempo que a mola do orbe + a tela levam para
    // mostrar o pulso. Resultado: o pico do pulso coincide com a sílaba ouvida (medido: ver scripts de teste).
    const atraso = Math.max(0, ATRASO_VOZ_MS + ((ctx.outputLatency || 0) + (ctx.baseLatency || 0)) * 1000 - ANTECIPACAO_MS)
    const alvo = agora - atraso
    for (let i = this.historico.length - 1; i >= 0; i--) if (this.historico[i].t <= alvo) return this.historico[i].v
    return this.historico[0]?.v ?? 0
  }

  /**
   * Volume 0..1 do microfone (só tem sinal enquanto ele está aberto). Janela mais larga que a da voz
   * do guia (-60..-8 dBFS): com o ganho automático do celular, a fala chega forte, e a janela estreita
   * deixava todas as barras no teto. Assim cada sílaba tem altura diferente.
   */
  nivelMic() {
    if (this.micSintetico !== null) return this.micSintetico
    const a = this.analisadorMic
    if (!this.micStream || !a) return 0
    a.getFloatTimeDomainData(this.buffer)
    let soma = 0
    for (let i = 0; i < this.buffer.length; i++) soma += this.buffer[i] * this.buffer[i]
    const db = 20 * Math.log10(Math.sqrt(soma / this.buffer.length) + 1e-9)
    const x = Math.min(1, Math.max(0, (db + 60) / 52))
    return x < 0.08 ? 0 : x * x * (3 - 2 * x)
  }

  /** Nível "falso" usado no modo texto / sem áudio: a legenda pulsa o orbe letra a letra. */
  simulado = 0

  /** Som curtinho e discreto de "tecla", para o modo texto. */
  tecla(pitch = 1) {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    const f = ctx.createBiquadFilter()
    o.type = 'sine'
    o.frequency.value = 1400 * pitch * (0.97 + Math.random() * 0.06)
    f.type = 'highpass'
    f.frequency.value = 600
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.025, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
    o.connect(f).connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.04)
  }

  // ───────────── efeitos da vinheta (tudo sintetizado, sem arquivos) ─────────────

  private ruido(ctx: AudioContext, dur: number) {
    const buf = ctx.createBuffer(1, Math.max(1, Math.round(ctx.sampleRate * dur)), ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    return src
  }

  /** Impacto curto de cada palavra do trailer: clique seco + "tum" grave. `forca` 0..1 sobe o peso. */
  impacto(forca = 0.5, tom = 1) {
    const ctx = this.destravar()
    if (!ctx) return
    const t = ctx.currentTime
    // clique: ruído muito curto, passa-alta
    const n = this.ruido(ctx, 0.05)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1800 * tom
    const gn = ctx.createGain()
    gn.gain.setValueAtTime(0.0001, t)
    gn.gain.exponentialRampToValueAtTime(0.09 + 0.08 * forca, t + 0.002)
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
    n.connect(hp).connect(gn).connect(ctx.destination)
    n.start(t)
    // tum: seno com queda de afinação
    const o = ctx.createOscillator()
    const go = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(150 * tom, t)
    o.frequency.exponentialRampToValueAtTime(55 * tom, t + 0.09)
    go.gain.setValueAtTime(0.0001, t)
    go.gain.exponentialRampToValueAtTime(0.18 + 0.2 * forca, t + 0.004)
    go.gain.exponentialRampToValueAtTime(0.0001, t + 0.13)
    o.connect(go).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.15)
  }

  private riserAtual: { parar: () => void } | null = null

  /** Tensão crescente por baixo do trailer (ruído filtrado + tom subindo). Corta seco em `pararRiser`. */
  riser(dur: number) {
    const ctx = this.destravar()
    if (!ctx) return
    const t = ctx.currentTime
    const n = this.ruido(ctx, dur + 0.1)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 2.5
    bp.frequency.setValueAtTime(300, t)
    bp.frequency.exponentialRampToValueAtTime(5200, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.11, t + dur)
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(70, t)
    o.frequency.exponentialRampToValueAtTime(420, t + dur)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 900
    const go = ctx.createGain()
    go.gain.setValueAtTime(0.0001, t)
    go.gain.exponentialRampToValueAtTime(0.045, t + dur)
    n.connect(bp).connect(g).connect(ctx.destination)
    o.connect(lp).connect(go).connect(ctx.destination)
    n.start(t)
    o.start(t)
    const parar = () => {
      const agora = ctx.currentTime
      for (const gg of [g, go]) {
        gg.gain.cancelScheduledValues(agora)
        gg.gain.setValueAtTime(gg.gain.value, agora)
        gg.gain.exponentialRampToValueAtTime(0.0001, agora + 0.03)
      }
      n.stop(agora + 0.05)
      o.stop(agora + 0.05)
    }
    this.riserAtual = { parar }
  }

  pararRiser() {
    this.riserAtual?.parar()
    this.riserAtual = null
  }

  /** Impacto grande do letreiro: grave profundo + estalo + cauda. */
  slam(tom = 1) {
    const ctx = this.destravar()
    if (!ctx) return
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const go = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(110 * tom, t)
    o.frequency.exponentialRampToValueAtTime(38 * tom, t + 0.35)
    go.gain.setValueAtTime(0.0001, t)
    go.gain.exponentialRampToValueAtTime(0.55, t + 0.006)
    go.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
    o.connect(go).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.62)
    const n = this.ruido(ctx, 0.4)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(5000, t)
    lp.frequency.exponentialRampToValueAtTime(300, t + 0.3)
    const gn = ctx.createGain()
    gn.gain.setValueAtTime(0.0001, t)
    gn.gain.exponentialRampToValueAtTime(0.22, t + 0.003)
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
    n.connect(lp).connect(gn).connect(ctx.destination)
    n.start(t)
  }

  /** "Florescer" do orbe nascendo: dois senos suaves subindo, com ataque lento. */
  florescer(atraso = 0) {
    const ctx = this.destravar()
    if (!ctx) return
    const t = ctx.currentTime + atraso
    ;[
      [392, 784],
      [588, 1176],
    ].forEach(([de, ate], i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(de, t)
      o.frequency.exponentialRampToValueAtTime(ate, t + 0.5)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(i ? 0.025 : 0.05, t + 0.18)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
      o.connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.95)
    })
  }

  /** "Whoosh" da vinheta: ruído filtrado varrendo do grave ao agudo + um grave curto de impacto. */
  whoosh() {
    const ctx = this.destravar()
    if (!ctx) return
    const t = ctx.currentTime
    const dur = 0.7
    const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * dur), ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const ruido = ctx.createBufferSource()
    ruido.buffer = buf
    const filtro = ctx.createBiquadFilter()
    filtro.type = 'bandpass'
    filtro.Q.value = 1.4
    filtro.frequency.setValueAtTime(260, t)
    filtro.frequency.exponentialRampToValueAtTime(3800, t + dur * 0.85)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.22)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    ruido.connect(filtro).connect(g).connect(ctx.destination)
    ruido.start(t)
    ruido.stop(t + dur)

    const o = ctx.createOscillator()
    const go = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(120, t)
    o.frequency.exponentialRampToValueAtTime(48, t + 0.35)
    go.gain.setValueAtTime(0.0001, t)
    go.gain.exponentialRampToValueAtTime(0.28, t + 0.02)
    go.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
    o.connect(go).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.42)
  }

  /** Sons de interface: conectar/desconectar (dois tons suaves). */
  sinal(tipo: 'conectar' | 'desconectar' | 'ouvindo') {
    const ctx = this.ctx
    if (!ctx) return
    const notas = tipo === 'conectar' ? [660, 880] : tipo === 'desconectar' ? [880, 587] : [988]
    notas.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.11
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = freq
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
      o.connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.3)
    })
  }
}

export const audio = new MotorAudio()
