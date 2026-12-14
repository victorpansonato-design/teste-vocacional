import { describe, expect, it } from 'vitest'
import { CURSOS } from '../teste/cursos'
import { AREAS } from '../teste/decisoes'
import { HISTORIAS, historiasPara } from './historias'

describe('histórias em quadrinhos', () => {
  it('seis histórias, uma por área, cada uma com um curso que existe no catálogo e com a área certa', () => {
    expect(HISTORIAS).toHaveLength(6)
    expect(new Set(HISTORIAS.map((h) => h.area)).size).toBe(6)
    for (const h of HISTORIAS) {
      const curso = CURSOS.find((c) => c.nome === h.curso)
      expect(curso, h.curso).toBeDefined()
      expect(curso!.area).toBe(h.area)
      expect(h.quadros).toHaveLength(4)
    }
  })

  it('a história da área da pessoa vem primeiro (áreas sem história usam a vizinha)', () => {
    for (const a of AREAS) {
      const primeira = historiasPara([a])[0]
      const temPropria = HISTORIAS.some((h) => h.area === a)
      if (temPropria) expect(primeira.area).toBe(a)
      expect(historiasPara([a])).toHaveLength(6)
    }
  })
})
