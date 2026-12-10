/**
 * Som da HQ: ambiente gravado (exterior/interior), trilha de suspense sintetizada e efeitos.
 *
 * Usa o MESMO AudioContext das vozes (audio.contexto): destravado no toque em "Começar o jogo",
 * e a voz da Lia/guia pode "abaixar" a trilha (ducking) sem latência entre contextos.
 * Arquivos em /public/jogo/som (licenças em creditos.json). Se um arquivo faltar ou falhar,
 * o efeito correspondente tem versão sintetizada — a cena nunca fica muda por erro de rede.
 */
import { audio } from '@/voz/audio'

/** Músicas do Wrapped (licenças em creditos.json): uma por par de cartões, em loop, com cruzamento. */
export const MUSICAS = {
  'wrapped-abertura': '/jogo/som/wrapped-abertura.mp3',
  'wrapped-revelacao': '/jogo/som/wrapped-revelacao.mp3',
  'wrapped-final': '/jogo/som/wrapped-final.mp3',
} as const
export type Musica = keyof typeof MUSICAS
/** Volume da música no Wrapped (o mestre ainda multiplica): na frente, como num story. */
const MUSICA = 0.62

export type Efeito = 'porta' | 'passos' | 'bip' | 'rajada' | 'whoosh' | 'toque' | 'escolha' | 'revelar' | 'luz'
type Ambiente = 'exterior' | 'interior' | null

const ARQUIVOS = {
  'ambiente-exterior': '/jogo/som/ambiente-exterior.mp3',
  'ambiente-interior': '/jogo/som/ambiente-interior.mp3',
  'porta-rangido': '/jogo/som/porta-rangido.mp3',
  'passos-escada': '/jogo/som/passos-escada.mp3',
  zumbido: '/jogo/som/zumbido.mp3',
  'vento-rajada': '/jogo/som/vento-rajada.mp3',
  bip: '/jogo/som/bip.mp3',
  clique: '/jogo/som/clique-eletronico.mp3',
} as const
type Arquivo = keyof typeof ARQUIVOS

const VOLUME = 0.9
/** Trilha de suspense: fundo discreto, entra devagar (a voz e o ambiente vêm na frente). */
const TRILHA = 0.1
/** Ambiente gravado (vento, insetos, sala vazia): só uma camada de fundo. */
const AMBIENTE = { exterior: 0.34, interior: 0.3 }
const nota = (m: number) => 440 * 2 ** ((m - 69) / 12)

export function criarSomAbertura() {
  let ctx: AudioContext | null = null
  let mestre: GainNode | null = null
  let trilha: GainNode | null = null
  let efeitos: GainNode | null = null
  let ambienteGanho: GainNode | null = null
  let mudo = false
  const buffers = new Map<Arquivo, AudioBuffer | null>()
  const carregando = new Map<Arquivo, Promise<AudioBuffer | null>>()
  let ambienteAtual: { nome: Ambiente; fonte: AudioBufferSourceNode | null; ganho: GainNode } | null = null
  let zumbido: { fonte: AudioBufferSourceNode; ganho: GainNode } | null = null
  const vivos = new Set<AudioScheduledSourceNode>()
  let drone: { parar: () => void; intensidade: (v: number) => void } | null = null
  let ruidoBranco: AudioBuffer | null = null
  let eco: ConvolverNode | null = null
  let musicaGanho: GainNode | null = null
  let musicaAtual: { nome: Musica; fonte: AudioBufferSourceNode; ganho: GainNode } | null = null
  let musicaPedida: Musica | null = null
  let musicaNivel = 1
  const musicas = new Map<Musica, Promise<AudioBuffer | null>>()

  function preparar() {
    if (ctx) return ctx
    ctx = audio.contexto ?? audio.destravar()
    if (!ctx) return null
    mestre = ctx.createGain()
    mestre.gain.value = mudo ? 0 : VOLUME
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 2.5
    mestre.connect(comp).connect(ctx.destination)
    trilha = ctx.createGain()
    trilha.gain.value = 0
    trilha.connect(mestre)
    efeitos = ctx.createGain()
    efeitos.connect(mestre)
    ambienteGanho = ctx.createGain()
    ambienteGanho.connect(mestre)
    musicaGanho = ctx.createGain()
    musicaGanho.connect(mestre)
    return ctx
  }

  function carregar(nome: Arquivo) {
    let p = carregando.get(nome)
    if (!p) {
      p = audio.carregar(ARQUIVOS[nome]).then((b) => { buffers.set(nome, b); return b })
      carregando.set(nome, p)
    }
    return p
  }

  /** Baixa e decodifica tudo (chamar logo ao entrar na HQ). */
  function precarregar() {
    if (!preparar()) return Promise.resolve()
    return Promise.all((Object.keys(ARQUIVOS) as Arquivo[]).map(carregar)).then(() => undefined)
  }

  function ruido() {
    if (!ruidoBranco && ctx) {
      ruidoBranco = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const d = ruidoBranco.getChannelData(0)
      let marrom = 0
      for (let i = 0; i < d.length; i++) { marrom = (marrom + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = marrom * 3.5 }
    }
    return ruidoBranco!
  }

  /** Eco curto de escadaria de concreto (resposta ao impulso sintetizada). */
  function escadaria() {
    if (eco || !ctx) return eco
    const c = ctx
    const dur = 1.6
    const ir = c.createBuffer(2, Math.round(c.sampleRate * dur), c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * 0.6
    }
    eco = c.createConvolver()
    eco.buffer = ir
    const g = c.createGain()
    g.gain.value = 0.42
    eco.connect(g).connect(efeitos!)
    return eco
  }

  function tocarBuffer(buf: AudioBuffer, destino: AudioNode, volume = 1, quando = 0, taxa = 1) {
    const c = ctx!
    const f = c.createBufferSource()
    const g = c.createGain()
    f.buffer = buf
    f.playbackRate.value = taxa
    g.gain.value = volume
    f.connect(g).connect(destino)
    f.start(c.currentTime + quando)
    vivos.add(f)
    f.onended = () => { vivos.delete(f); f.disconnect(); g.disconnect() }
    return f
  }

  /** Sopro de ar filtrado (fallback de rajada/whoosh, e o "ar" da trilha). */
  function sopro(dur: number, de: number, ate: number, pico: number, quando = 0) {
    const c = ctx!
    const f = c.createBufferSource()
    f.buffer = ruido()
    f.loop = true
    const filtro = c.createBiquadFilter()
    filtro.type = 'bandpass'
    filtro.Q.value = 0.9
    const t = c.currentTime + quando
    filtro.frequency.setValueAtTime(de, t)
    filtro.frequency.exponentialRampToValueAtTime(ate, t + dur)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + dur * 0.55)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    f.connect(filtro).connect(g).connect(efeitos!)
    f.start(t)
    f.stop(t + dur + 0.05)
    vivos.add(f)
    f.onended = () => { vivos.delete(f); f.disconnect(); filtro.disconnect(); g.disconnect() }
  }

  function tom(hz: number, dur: number, pico: number, tipo: OscillatorType = 'sine', quando = 0, destino?: AudioNode) {
    const c = ctx!
    const o = c.createOscillator()
    const g = c.createGain()
    const t = c.currentTime + quando
    o.type = tipo
    o.frequency.value = hz
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(pico, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(destino ?? efeitos!)
    o.start(t)
    o.stop(t + dur + 0.02)
    vivos.add(o)
    o.onended = () => { vivos.delete(o); o.disconnect(); g.disconnect() }
  }

  /**
   * Trilha de suspense: um drone grave em Ré (Ré + Lá, levemente desafinados entre si), um "ar"
   * filtrado que respira devagar e sinos agudos esparsos. Intensidade 0..1 abre o filtro.
   */
  function criarDrone() {
    const c = ctx!
    const saida = c.createGain()
    saida.gain.value = 1
    const filtro = c.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.value = 420
    filtro.Q.value = 0.6
    filtro.connect(saida).connect(trilha!)
    const osc: OscillatorNode[] = []
    for (const [m, det, vol, tipo] of [[38, -4, 0.2, 'sawtooth'], [38, 5, 0.2, 'sawtooth'], [45, 2, 0.12, 'triangle'], [50, -3, 0.06, 'sine'], [26, 0, 0.22, 'sine']] as const) {
      const o = c.createOscillator()
      o.type = tipo
      o.frequency.value = nota(m)
      o.detune.value = det
      const g = c.createGain()
      g.gain.value = vol
      o.connect(g).connect(filtro)
      o.start()
      osc.push(o)
    }
    // o filtro respira (LFO lento): a trilha "anda" sem melodia
    const lfo = c.createOscillator()
    lfo.frequency.value = 0.07
    const lfoG = c.createGain()
    lfoG.gain.value = 140
    lfo.connect(lfoG).connect(filtro.frequency)
    lfo.start()
    // ar
    const ar = c.createBufferSource()
    ar.buffer = ruido()
    ar.loop = true
    const arF = c.createBiquadFilter()
    arF.type = 'bandpass'
    arF.frequency.value = 900
    arF.Q.value = 0.5
    const arG = c.createGain()
    arG.gain.value = 0.035
    ar.connect(arF).connect(arG).connect(trilha!)
    ar.start()
    // sinos esparsos (Ré menor: Lá, Fá, Mi, Ré agudos)
    const sinos = [81, 77, 76, 74, 84, 79]
    let i = 0
    const intervalo = window.setInterval(() => {
      if (!ctx || ctx.state !== 'running') return
      const m = sinos[i++ % sinos.length]
      tom(nota(m), 3.2, 0.025, 'sine', 0, trilha!)
      tom(nota(m) * 2.76, 1.4, 0.006, 'sine', 0, trilha!)
    }, 4200)
    return {
      intensidade(v: number) {
        const t = c.currentTime
        filtro.frequency.cancelScheduledValues(t)
        filtro.frequency.setTargetAtTime(380 + v * 900, t, 0.8)
        arG.gain.setTargetAtTime(0.03 + v * 0.03, t, 0.8)
      },
      parar() {
        window.clearInterval(intervalo)
        const t = c.currentTime
        saida.gain.setTargetAtTime(0, t, 0.4)
        arG.gain.setTargetAtTime(0, t, 0.4)
        setTimeout(() => { for (const o of [...osc, lfo]) { try { o.stop() } catch { /* ok */ } } try { ar.stop() } catch { /* ok */ } saida.disconnect() }, 2000)
      },
    }
  }

  return {
    precarregar,

    /** Começa a trilha (chamar dentro do toque ou logo depois dele). */
    iniciar() {
      const c = preparar()
      if (!c) return
      if (c.state !== 'running') void c.resume().catch(() => {})
      if (!drone) drone = criarDrone()
      trilha!.gain.cancelScheduledValues(c.currentTime)
      trilha!.gain.setTargetAtTime(TRILHA, c.currentTime, 2.5)
    },

    intensidade(v: number) { drone?.intensidade(v) },

    /** Troca o ambiente com cruzamento (exterior → interior). */
    async ambiente(nome: Ambiente, fadeS = 1.6) {
      const c = preparar()
      if (!c) return
      const antigo = ambienteAtual
      if (antigo?.nome === nome) return
      if (antigo) {
        antigo.ganho.gain.setTargetAtTime(0, c.currentTime, fadeS / 3)
        const f = antigo.fonte
        setTimeout(() => { try { f?.stop() } catch { /* ok */ } antigo.ganho.disconnect() }, fadeS * 1000 + 400)
      }
      ambienteAtual = null
      if (!nome) return
      const buf = await carregar(nome === 'exterior' ? 'ambiente-exterior' : 'ambiente-interior')
      const ganho = c.createGain()
      ganho.gain.value = 0
      ganho.connect(ambienteGanho!)
      let fonte: AudioBufferSourceNode | null = null
      if (buf) {
        fonte = c.createBufferSource()
        fonte.buffer = buf
        fonte.loop = true
        fonte.connect(ganho)
        fonte.start()
      } else {
        // sem arquivo: vento sintetizado
        fonte = c.createBufferSource()
        fonte.buffer = ruido()
        fonte.loop = true
        const filtro = c.createBiquadFilter()
        filtro.type = 'lowpass'
        filtro.frequency.value = nome === 'exterior' ? 700 : 380
        fonte.connect(filtro).connect(ganho)
        fonte.start()
      }
      ganho.gain.setTargetAtTime(AMBIENTE[nome], c.currentTime, fadeS / 3)
      ambienteAtual = { nome, fonte, ganho }
    },

    /** Zumbido elétrico baixinho (o protótipo ligado na oficina). */
    async zumbido(ligar: boolean) {
      const c = preparar()
      if (!c) return
      if (!ligar) {
        const z = zumbido
        zumbido = null
        if (z) { z.ganho.gain.setTargetAtTime(0, c.currentTime, 0.3); setTimeout(() => { try { z.fonte.stop() } catch { /* ok */ } }, 1500) }
        return
      }
      if (zumbido) return
      const buf = await carregar('zumbido')
      const ganho = c.createGain()
      ganho.gain.value = 0
      ganho.connect(efeitos!)
      const fonte = c.createBufferSource()
      if (buf) { fonte.buffer = buf; fonte.connect(ganho) } else {
        // 120 Hz com harmônicos: a "voz" de um transformador pequeno
        fonte.buffer = ruido()
        const f = c.createBiquadFilter()
        f.type = 'bandpass'; f.frequency.value = 120; f.Q.value = 30
        fonte.connect(f).connect(ganho)
      }
      fonte.loop = true
      fonte.start()
      ganho.gain.setTargetAtTime(0.18, c.currentTime, 0.4)
      zumbido = { fonte, ganho }
    },

    tocar(efeito: Efeito) {
      const c = preparar()
      if (!c || c.state !== 'running') return
      const b = (n: Arquivo) => buffers.get(n) ?? null
      switch (efeito) {
        case 'porta': {
          const buf = b('porta-rangido')
          if (buf) { tocarBuffer(buf, efeitos!, 1); const e = escadaria(); if (e) tocarBuffer(buf, e, 0.5) }
          else { tom(180, 1.6, 0.05, 'sawtooth'); tom(240, 1.2, 0.03, 'sawtooth', 0.3) }
          break
        }
        case 'passos': {
          const buf = b('passos-escada')
          // os passos foram gravados ao ar livre: o eco de escadaria põe a Lia dentro do prédio
          if (buf) { tocarBuffer(buf, efeitos!, 1.9); const e = escadaria(); if (e) tocarBuffer(buf, e, 1.3) }
          else [0, 0.38, 0.74, 1.1].forEach((q) => sopro(0.12, 900, 300, 0.2, q))
          break
        }
        case 'bip': {
          // o protótipo liga: clique gravado do interruptor + um bip baixo e limpo
          const clique = b('clique')
          if (clique) tocarBuffer(clique, efeitos!, 1)
          tom(1975, 0.09, 0.05, 'sine', 0.12)
          tom(2637, 0.14, 0.035, 'sine', 0.24)
          break
        }
        case 'rajada': {
          const buf = b('vento-rajada')
          if (buf) tocarBuffer(buf, efeitos!, 0.8)
          else sopro(1.4, 300, 1400, 0.25)
          break
        }
        case 'whoosh':
          sopro(0.7, 250, 2400, 0.3)
          tom(nota(38), 0.9, 0.08, 'sine')
          break
        case 'toque':
          tom(nota(76), 0.22, 0.06)
          break
        case 'escolha':
          tom(nota(74), 0.5, 0.07)
          tom(nota(81), 0.7, 0.06, 'sine', 0.08)
          tom(nota(86), 0.9, 0.04, 'sine', 0.16)
          break
        case 'luz': {
          // a sala acende: o clique do interruptor e um acorde morno que abre
          const clique = b('clique')
          if (clique) tocarBuffer(clique, efeitos!, 0.9)
          tom(nota(62), 1.6, 0.05, 'sine', 0.06)
          tom(nota(69), 1.8, 0.04, 'sine', 0.12)
          tom(nota(74), 2, 0.03, 'sine', 0.2)
          break
        }
        case 'revelar':
          // impacto grave + brilho: o orbe aparece
          tom(nota(26), 1.6, 0.22, 'sine')
          sopro(1.2, 4000, 600, 0.12)
          tom(nota(81), 2.4, 0.04, 'sine', 0.15)
          tom(nota(88), 2.4, 0.025, 'sine', 0.3)
          break
      }
    },

    /** Abaixa a trilha enquanto alguém fala (e volta depois). */
    abaixar(sim: boolean) {
      if (!ctx || !trilha) return
      trilha.gain.setTargetAtTime(sim ? TRILHA * 0.4 : TRILHA, ctx.currentTime, 0.25)
      if (ambienteGanho) ambienteGanho.gain.setTargetAtTime(sim ? 0.5 : 1, ctx.currentTime, 0.25)
    },

    /** Baixa as músicas do Wrapped (chamar um pouco antes do fim). */
    precarregarMusicas() {
      if (!preparar()) return
      for (const m of Object.keys(MUSICAS) as Musica[]) if (!musicas.has(m)) musicas.set(m, audio.carregar(MUSICAS[m]))
    },

    /**
     * Troca a música com cruzamento (null para em fade). A primeira música também tira de cena a
     * trilha de suspense e o ambiente da HQ: o Wrapped é outra energia.
     */
    async musica(nome: Musica | null, fadeS = 1.1) {
      const c = preparar()
      if (!c || !musicaGanho) return
      musicaPedida = nome
      if (musicaAtual?.nome === nome) return
      const t = c.currentTime
      if (nome) {
        trilha?.gain.setTargetAtTime(0, t, 0.6)
        ambienteGanho?.gain.setTargetAtTime(0, t, 0.6)
      }
      const antiga = musicaAtual
      musicaAtual = null
      if (antiga) {
        antiga.ganho.gain.cancelScheduledValues(t)
        antiga.ganho.gain.setTargetAtTime(0, t, fadeS / 3)
        setTimeout(() => { try { antiga.fonte.stop() } catch { /* ok */ } antiga.ganho.disconnect() }, fadeS * 1000 + 600)
      }
      if (!nome) {
        // de volta à HQ ("Fazer de novo"): o ambiente volta; a trilha volta no iniciar()
        ambienteGanho?.gain.setTargetAtTime(1, t, 0.6)
        musicaNivel = 1
        musicaGanho.gain.setTargetAtTime(1, t, 0.3)
        return
      }
      if (!musicas.has(nome)) musicas.set(nome, audio.carregar(MUSICAS[nome]))
      const buf = await musicas.get(nome)!
      // enquanto baixava, outra música pode ter sido pedida (a pessoa avançou rápido)
      if (!buf || musicaPedida !== nome || !ctx || !musicaGanho || musicaAtual) return
      const fonte = ctx.createBufferSource()
      fonte.buffer = buf
      fonte.loop = true
      const ganho = ctx.createGain()
      ganho.gain.value = 0
      fonte.connect(ganho).connect(musicaGanho)
      fonte.start()
      ganho.gain.setTargetAtTime(MUSICA, ctx.currentTime, fadeS / 3)
      musicaAtual = { nome, fonte, ganho }
    },

    /** Nível da música (1 no Wrapped; mais baixo na tela de cursos, para ler). */
    nivelMusica(v: number) {
      musicaNivel = v
      if (ctx && musicaGanho) musicaGanho.gain.setTargetAtTime(musicaNivel, ctx.currentTime, 0.5)
    },

    mutar(sim: boolean) {
      mudo = sim
      if (ctx && mestre) mestre.gain.setTargetAtTime(sim ? 0 : VOLUME, ctx.currentTime, 0.05)
    },

    encerrar() {
      drone?.parar()
      drone = null
      for (const f of vivos) { try { f.stop() } catch { /* ok */ } }
      vivos.clear()
      if (zumbido) { try { zumbido.fonte.stop() } catch { /* ok */ } zumbido = null }
      if (ambienteAtual) { try { ambienteAtual.fonte?.stop() } catch { /* ok */ } ambienteAtual = null }
      if (musicaAtual) { try { musicaAtual.fonte.stop() } catch { /* ok */ } musicaAtual = null }
      musicaPedida = null
      const m = mestre
      if (ctx && m) { m.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => m.disconnect(), 1200) }
      ctx = null
      mestre = trilha = efeitos = ambienteGanho = musicaGanho = null
    },
  }
}

export type SomAbertura = ReturnType<typeof criarSomAbertura>
