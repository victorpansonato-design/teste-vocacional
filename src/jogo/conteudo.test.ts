import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { creditos, opcoesAtividade, opcoesPortal, resultado, type Atividade, type Portal } from './conteudo'

const atividades = Object.keys(opcoesAtividade) as Atividade[]
const portais = Object.keys(opcoesPortal) as Portal[]
const publico = path.join(__dirname, '../../public')

describe('conteúdo do teste vocacional', () => {
  it('tem as chaves combinadas', () => {
    expect(atividades).toEqual(['prototipo', 'pessoas'])
    expect(portais).toEqual(['tecnologia', 'saude'])
  })

  it('cada portal aponta para uma imagem WebP existente, com alt e crédito', () => {
    for (const p of portais) {
      const { imagem, alt } = opcoesPortal[p]
      expect(imagem).toBe(`/jogo/portal-${p}.webp`)
      expect(alt.length).toBeGreaterThan(20)
      const arquivo = path.join(publico, imagem)
      expect(existsSync(arquivo)).toBe(true)
      expect(readFileSync(arquivo).subarray(8, 12).toString('ascii')).toBe('WEBP')
      expect(creditos[p].fonte).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      expect(creditos[p].licenca).toMatch(/^CC /)
    }
  })

  it.each(atividades.flatMap((a) => portais.map((p) => [a, p] as const)))('resultado(%s, %s) cita as duas respostas e só cursos oficiais', (a, p) => {
    const r = resultado(a, p)
    expect(r.area).not.toBe('')
    expect(r.texto).toContain(opcoesAtividade[a].titulo.toLowerCase())
    expect(r.texto).toContain(opcoesPortal[p].titulo)
    expect(r.cursos.length).toBeGreaterThanOrEqual(2)
    expect(new Set(r.cursos.map((c) => c.url)).size).toBe(r.cursos.length)
    for (const c of r.cursos) {
      expect(c.url).toMatch(/^https:\/\/anchieta\.br\/graduacao\/[a-z0-9-]+\/$/)
      expect(c.nome).not.toBe('')
      expect(c.motivo).toMatch(/^Você /)
    }
  })

  it('devolve cópias: mexer no resultado não altera o conteúdo', () => {
    resultado('prototipo', 'tecnologia').cursos[0].nome = 'x'
    expect(resultado('prototipo', 'tecnologia').cursos[0].nome).toBe('Engenharia de Software')
  })
})
