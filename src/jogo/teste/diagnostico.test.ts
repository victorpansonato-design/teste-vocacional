import { describe, expect, it } from 'vitest'
import { DECISOES, TIPOS, type Tipo } from './decisoes'
import { perfil, sugerir, vetorDoCodigo, type Curso, type Respostas } from './diagnostico'

// catálogo de exemplo (o real vem de cursos.ts); cobre todas as áreas
const c = (id: string, area: Curso['area'], codigo: string): Curso => ({ id, nome: id, url: `https://anchieta.br/${id}`, area, codigo, aprende: [] })
const CURSOS = [
  c('engenharia-civil', 'engenharias', 'RIC'), c('engenharia-eletrica', 'engenharias', 'RIC'),
  c('ciencia-da-computacao', 'tecnologia', 'IRC'), c('ads', 'tecnologia', 'ICR'),
  c('enfermagem', 'saude', 'SIR'), c('fisioterapia', 'saude', 'SRI'), c('biomedicina', 'saude', 'IRS'),
  c('administracao', 'negocios', 'ECS'), c('contabeis', 'negocios', 'CEI'),
  c('direito', 'direito', 'EIS'), c('publicidade', 'comunicacao', 'AES'), c('design', 'comunicacao', 'ARE'),
  c('pedagogia', 'educacao', 'SAE'), c('psicologia', 'humanas', 'SIA'),
]

/** Escolhe, em cada decisão, a opção com mais peso no tipo pedido (e na área, para desempatar). */
function so(tipo: Tipo, area?: Curso['area']): Respostas {
  return Object.fromEntries(DECISOES.map((d) => {
    const ordem = [...d.opcoes].sort((a, b) => ((b.tipos[tipo] ?? 0) + (area ? (b.areas[area] ?? 0) * 0.5 : 0)) - ((a.tipos[tipo] ?? 0) + (area ? (a.areas[area] ?? 0) * 0.5 : 0)))
    return [d.id, ordem.slice(0, d.escolhas ?? 1).map((o) => o.id)]
  }))
}

describe('decisões', () => {
  it('têm ids únicos e textos para fala e resultado', () => {
    const ids = DECISOES.flatMap((d) => d.opcoes.map((o) => o.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const d of DECISOES) {
      expect(d.pergunta.length).toBeGreaterThan(10)
      for (const o of d.opcoes) {
        expect(o.evidencia).toMatch(/\.$/)
        if (!d.escolhas) expect(o.reacao.length).toBeGreaterThan(5)
      }
    }
  })

  it('não usam adjetivo com gênero para quem joga', () => {
    const textos = DECISOES.flatMap((d) => [d.pergunta, ...d.opcoes.flatMap((o) => [o.rotulo, o.evidencia, o.reacao])]).join(' ')
    expect(textos).not.toMatch(/\b(bem-vind[oa]|pront[oa] para|sozinh[oa] você|obrigad[oa])\b/i)
  })

  it('oferecem todos os tipos várias vezes', () => {
    for (const t of TIPOS) {
      const n = DECISOES.slice(0, 8).flatMap((d) => d.opcoes).filter((o) => (o.tipos[t] ?? 0) >= 1).length
      expect(n, t).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('diagnóstico', () => {
  it('perfil normalizado fica entre 0 e 1 e ordena os tipos', () => {
    const p = perfil(so('R'))
    for (const t of TIPOS) { expect(p.tipos[t]).toBeGreaterThanOrEqual(0); expect(p.tipos[t]).toBeLessThanOrEqual(1) }
    expect(p.ordem[0]).toBe('R')
  })

  it('código de Holland vira vetor com pesos decrescentes', () => {
    const v = vetorDoCodigo('SIR')
    expect(v.S).toBeGreaterThan(v.I)
    expect(v.I).toBeGreaterThan(v.R)
    expect(v.A).toBe(0)
  })

  it.each([
    ['R', 'engenharias', ['engenharia-civil', 'engenharia-eletrica']],
    ['I', 'tecnologia', ['ciencia-da-computacao', 'ads']],
    ['S', 'saude', ['enfermagem', 'fisioterapia']],
    ['A', 'comunicacao', ['publicidade', 'design']],
    ['E', 'negocios', ['administracao']],
    ['C', 'negocios', ['contabeis', 'administracao']],
  ] as const)('perfil %s com área %s cai nos cursos esperados', (tipo, area, esperados) => {
    const { sugestoes } = sugerir(so(tipo, area), CURSOS)
    expect(esperados).toContain(sugestoes[0].curso.id)
    expect(sugestoes.length).toBeGreaterThanOrEqual(3)
    expect(sugestoes.length).toBeLessThanOrEqual(5)
    expect(sugestoes[0].porques.length).toBeGreaterThan(0)
  })

  it('quem escolhe a lei e o escritório de advocacia vê Direito', () => {
    const r = so('E', 'direito')
    r.biblioteca = ['d5-lei']
    r.janela = ['d9-tribunal', 'd9-empresa']
    expect(sugerir(r, CURSOS).sugestoes.slice(0, 3).map((s) => s.curso.id)).toContain('direito')
  })

  it('fuzz: todo curso é alcançável e nenhum domina os resultados', () => {
    let semente = 7
    const aleatorio = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
    const primeiro = new Map<string, number>()
    const aparece = new Map<string, number>()
    const N = 3000
    for (let i = 0; i < N; i++) {
      const r: Respostas = Object.fromEntries(DECISOES.map((d) => {
        const ops = [...d.opcoes].sort(() => aleatorio() - 0.5)
        return [d.id, ops.slice(0, d.escolhas ?? 1).map((o) => o.id)]
      }))
      const { sugestoes } = sugerir(r, CURSOS)
      const top = sugestoes[0].curso.id
      primeiro.set(top, (primeiro.get(top) ?? 0) + 1)
      for (const s of sugestoes.slice(0, 3)) aparece.set(s.curso.id, (aparece.get(s.curso.id) ?? 0) + 1)
    }
    // todo curso aparece entre as 3 primeiras sugestões em algum perfil
    for (const curso of CURSOS) expect(aparece.get(curso.id) ?? 0, curso.id).toBeGreaterThan(0)
    for (const [id, n] of primeiro) expect(n / N, id).toBeLessThan(0.4)

  }, 30000)
})
