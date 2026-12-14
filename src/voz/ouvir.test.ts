import { describe, expect, it } from 'vitest'
import { lerCabecalhoWav } from '../../servidor/rotas'
import { DetectorFala, codificarWav } from './ouvir'

const MS = (2048 / 48000) * 1000 // ~42,7 ms por quadro (bloco do gravador a 48 kHz)

function rodar(trechos: [number, number][], ruido = 1.5) {
  const d = new DetectorFala(MS)
  const eventos: { ev: string; ms: number }[] = []
  let t = 0
  let semente = 3
  const aleatorio = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
  for (const [db, duracao] of trechos) {
    for (let fim = t + duracao; t < fim; t += MS) {
      const ev = d.quadro(db + (aleatorio() - 0.5) * 2 * ruido)
      if (ev) eventos.push({ ev, ms: Math.round(t) })
    }
  }
  return eventos
}

describe('detector de fala', () => {
  it('sala silenciosa: começa logo que fala e termina ~1,2 s depois', () => {
    const ev = rodar([[-68, 1000], [-30, 1500], [-68, 1500]])
    expect(ev.map((e) => e.ev)).toEqual(['inicio', 'fim'])
    expect(ev[0].ms).toBeGreaterThanOrEqual(1000)
    expect(ev[0].ms).toBeLessThan(1200)
    expect(ev[1].ms).toBeGreaterThan(2500 + 1100)
    expect(ev[1].ms).toBeLessThan(2500 + 1400)
  })
  it('pausas curtas entre palavras não encerram a fala', () => {
    const ev = rodar([[-68, 600], [-30, 700], [-68, 400], [-32, 600], [-68, 350], [-28, 500], [-68, 1500]])
    expect(ev.map((e) => e.ev)).toEqual(['inicio', 'fim'])
  })
  it('ambiente barulhento (rua, ventilador): ainda separa voz de ruído', () => {
    const ev = rodar([[-42, 1500], [-22, 1200], [-42, 1500]], 3)
    expect(ev.map((e) => e.ev)).toEqual(['inicio', 'fim'])
  })
  it('só ruído constante não vira fala', () => {
    expect(rodar([[-45, 6000]], 3)).toEqual([])
  })
  it('telefone ditado em blocos, com pausas de 1,2 s, não é cortado no meio', () => {
    const d = new DetectorFala(MS, 1700)
    const evs: string[] = []
    const trechos: [number, number][] = [[-68, 600], [-30, 600], [-68, 1200], [-30, 900], [-68, 1200], [-30, 900], [-68, 2200]]
    for (const [db, dur] of trechos) for (let t = 0; t < dur; t += MS) { const e = d.quadro(db); if (e) evs.push(e) }
    expect(evs).toEqual(['inicio', 'fim'])
  })
  it('microfone fraco (fala só 12 dB acima do ruído) ainda é ouvido', () => {
    expect(rodar([[-60, 1000], [-48, 1200], [-60, 2000]], 1).map((e) => e.ev)).toEqual(['inicio', 'fim'])
  })
  it('clique curto (< 90 ms) não vira fala', () => {
    expect(rodar([[-68, 800], [-25, 40], [-68, 2000]])).toEqual([])
  })
})

describe('WAV', () => {
  it('reduz para 16 kHz mono 16-bit com cabeçalho válido', () => {
    const bloco = new Float32Array(48000).map((_, i) => Math.sin((i / 48000) * 2 * Math.PI * 220) * 0.5)
    const wav = codificarWav([bloco.slice(0, 20000), bloco.slice(20000)], 48000)
    const cab = lerCabecalhoWav(wav)
    expect(cab).toMatchObject({ canais: 1, taxa: 16000 })
    expect(cab!.segundos).toBeCloseTo(1, 2)
    // a senoide continua lá (pico ~0,5 → ~16383)
    const amostras = new Int16Array(wav.buffer, 44)
    const pico = Math.max(...amostras)
    expect(pico).toBeGreaterThan(15000)
    expect(pico).toBeLessThan(17000)
  })
  it('44,1 kHz também', () => {
    const wav = codificarWav([new Float32Array(44100)], 44100)
    expect(lerCabecalhoWav(wav)!.segundos).toBeCloseTo(1, 2)
  })
})
