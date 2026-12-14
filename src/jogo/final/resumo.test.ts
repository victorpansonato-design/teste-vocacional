import { describe, expect, it } from 'vitest'
import { AREAS, DECISOES } from '../teste/decisoes'
import { AREA_VISUAL } from './areas'
import { PERFIS_DEMO, respostasDemo, resumir } from './resumo'

describe('resumo do fim', () => {
  it('toda área tem visual (cor, tinta, roupa)', () => {
    for (const a of AREAS) {
      expect(AREA_VISUAL[a].cor).toMatch(/^#[0-9a-f]{6}$/)
      expect(AREA_VISUAL[a].roupa.length).toBeGreaterThan(10)
    }
  })

  it.each(Object.keys(PERFIS_DEMO))('perfil de demonstração "%s" gera um resumo completo', (nome) => {
    const r = resumir(respostasDemo(nome))
    expect(r.sugestoes.length).toBeGreaterThanOrEqual(3)
    expect(r.area).toBe(r.sugestoes[0].curso.area)
    expect(r.areas[0]).toBe(r.area)
    expect(new Set(r.areas).size).toBe(r.areas.length)
    expect(r.marcantes).toHaveLength(3)
    expect(r.decisoes).toBe(DECISOES.length)
    // explorar não repete o que já foi sugerido
    const sugeridos = new Set(r.sugestoes.map((s) => s.curso.id))
    for (const c of r.explorar) expect(sugeridos.has(c.id)).toBe(false)
  })

  it.each(Object.keys(PERFIS_DEMO))('o "outro lado" de "%s" é o 2º jeito e fica fora das sugestões', (nome) => {
    const r = resumir(respostasDemo(nome))
    if (!r.outroLado) return
    expect(r.outroLado.tipo).toBe(r.perfil.ordem[1])
    expect(r.outroLado.curso.codigo[0]).toBe(r.outroLado.tipo)
    expect(r.sugestoes.some((s) => s.curso.id === r.outroLado!.curso.id)).toBe(false)
    expect(r.outroLado.porque ?? '').not.toMatch(/imaginou/)
  })

  it('as escolhas marcantes vêm das salas, não da grade final', () => {
    const r = resumir(respostasDemo('tecnologia'))
    const final = new Set(DECISOES.filter((d) => (d.escolhas ?? 1) > 1).flatMap((d) => d.opcoes.map((o) => o.id)))
    for (const m of r.marcantes) expect(final.has(m.id)).toBe(false)
  })
})
