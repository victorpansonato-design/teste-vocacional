import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { todasAsFalasDaCida } from './falasCida'
import { agradecimento, cidaDepois } from './salas'

const gravadas = JSON.parse(readFileSync('public/audio/abertura/cida/manifest.json', 'utf8')) as Record<string, unknown>

describe('voz da Dona Cida', () => {
  const falas = todasAsFalasDaCida()

  it('toda fala que ela pode dizer está gravada', () => {
    const faltando = falas.filter((f) => !gravadas[f.texto]).map((f) => f.texto)
    expect(faltando).toEqual([])
  })

  it('o texto do balão não leva marcação de interpretação', () => {
    for (const f of falas) expect(f.texto).not.toMatch(/\[|\]/)
  })

  it('cobre as falas montadas na hora (agradecimento e reações)', () => {
    const textos = new Set(falas.map((f) => f.texto))
    for (const t of agradecimento({ atelie: ['d3-tremula'], 'sala-de-aula': ['d8-manual'] }, 'Victor')) expect(textos.has(t)).toBe(true)
    expect(textos.has(cidaDepois('d6-causa')!.falas[0])).toBe(true)
  })
})
