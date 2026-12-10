import { describe, expect, it } from 'vitest'
import { formaDaLetra, linhaDoTempo, pesosEm, suavizar, pesosVazios, type Letra } from './visemas'

const letras = (texto: string, passo = 80, inicio = 0): Letra[] => [...texto].map((c, i) => [c, inicio + i * passo, inicio + (i + 1) * passo])

describe('formas de boca', () => {
  it('classifica vogais e consoantes do português', () => {
    expect(formaDaLetra('ã')).toBe('a')
    expect(formaDaLetra('Ê')).toBe('e')
    expect(formaDaLetra('õ')).toBe('o')
    expect(formaDaLetra('p')).toBe('fechada')
    expect(formaDaLetra('v')).toBe('f')
    expect(formaDaLetra('ç')).toBe('meia')
    expect(formaDaLetra(' ')).toBeNull()
    expect(formaDaLetra('?')).toBeNull()
  })

  it('ignora as marcações de interpretação', () => {
    const q = linhaDoTempo(letras('[whispers] Pa'))
    expect(q.map((x) => x.forma)).toEqual(['fechada', 'a'])
    expect(q[0].t0).toBe(11 * 80)
  })

  it('fecha a boca fora da fala e numa pausa longa', () => {
    const q = linhaDoTempo([...letras('ma', 80), ...letras('pa', 80, 1000)])
    expect(Object.values(pesosEm(q, -500)).every((v) => v === 0)).toBe(true)
    expect(pesosEm(q, 90).a).toBe(1)
    expect(pesosEm(q, 600).fechada).toBe(1)
    expect(Object.values(pesosEm(q, 5000)).every((v) => v === 0)).toBe(true)
  })

  it('consoante puxa a vogal seguinte', () => {
    const q = linhaDoTempo(letras('ta'))
    const p = pesosEm(q, 70)
    expect(p.meia).toBeGreaterThan(0.5)
    expect(p.a).toBeGreaterThan(0.3)
  })

  it('suaviza sem ultrapassar o alvo', () => {
    const atual = pesosVazios()
    const alvo = { ...pesosVazios(), a: 1 }
    suavizar(atual, alvo, 1 / 60)
    expect(atual.a).toBeGreaterThan(0.2)
    expect(atual.a).toBeLessThan(1)
    for (let i = 0; i < 120; i++) suavizar(atual, alvo, 1 / 60)
    expect(atual.a).toBeCloseTo(1, 3)
  })
})
