import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CURSOS } from '@/jogo/teste/cursos'
import { AREAS, TIPOS } from '@/jogo/teste/decisoes'
import { perfil, sugerir, type Respostas } from '@/jogo/teste/diagnostico'
import { decisoesDa } from '@/jogo/teste/edicoes'
import { codificar, decodificar } from '@/jogo/final/convite'
import { respostasDemo, resumir } from '@/jogo/final/resumo'
import { PERFIS_UNI, PERGUNTAS } from './perguntas'

const DECISOES = decisoesDa('uni')
const opcoes = PERGUNTAS.flatMap((p) => p.opcoes)
const demo = (nome: string) => respostasDemo(nome, DECISOES, PERFIS_UNI)

describe('perguntas do teste rápido', () => {
  it('são quinze, com ids únicos e textos curtos que cabem no quadro', () => {
    expect(PERGUNTAS).toHaveLength(15)
    expect(new Set(opcoes.map((o) => o.id)).size).toBe(opcoes.length)
    for (const p of PERGUNTAS) {
      expect(p.titulo.length, p.titulo).toBeLessThanOrEqual(42)
      expect(p.opcoes.length % 2).toBe(0)
      expect(p.opcoes.length).toBeLessThanOrEqual(9) // o convite usa um dígito por escolha
      for (const o of p.opcoes) {
        expect(o.rotulo.length, o.rotulo).toBeLessThanOrEqual(30)
        expect(o.evidencia).toMatch(/\.$/)
      }
    }
  })

  it('toda opção tem foto WebP própria, com crédito', () => {
    const creditos = JSON.parse(readFileSync(path.join(__dirname, '../../public/jogo/uni/creditos.json'), 'utf8')) as { id: string; pexels_url: string }[]
    for (const o of opcoes) {
      const arquivo = path.join(__dirname, '../../public', o.foto)
      expect(existsSync(arquivo), o.foto).toBe(true)
      expect(readFileSync(arquivo).subarray(8, 12).toString('ascii')).toBe('WEBP')
      expect(creditos.find((c) => c.id === o.id)?.pexels_url).toMatch(/^https:\/\/www\.pexels\.com\/photo\/\d+\/$/)
    }
  })

  it('não usam adjetivo com gênero para quem responde', () => {
    const textos = PERGUNTAS.flatMap((p) => [p.titulo, ...p.opcoes.flatMap((o) => [o.rotulo, o.evidencia])]).join(' ')
    expect(textos).not.toMatch(/\b(bem-vind[oa]|pront[oa]|sozinh[oa]|obrigad[oa]|organizad[oa])\b/i)
  })

  it('cada jeito de resolver aparece como principal em pelo menos sete perguntas', () => {
    for (const t of TIPOS) expect(PERGUNTAS.filter((p) => p.opcoes.some((o) => (o.tipos[t] ?? 0) >= 1)).length, t).toBeGreaterThanOrEqual(7)
  })

  it('cada área aparece em pelo menos cinco perguntas', () => {
    for (const a of AREAS) expect(PERGUNTAS.filter((p) => p.opcoes.some((o) => (o.areas[a] ?? 0) > 0)).length, a).toBeGreaterThanOrEqual(5)
  })
})

describe('diagnóstico do teste rápido com o catálogo real', () => {
  it.each([
    ['saude', ['saude']], ['laboratorio', ['saude']], ['tecnologia', ['tecnologia']], ['engenharias', ['engenharias', 'tecnologia']],
    ['comunicacao', ['comunicacao']], ['negocios', ['negocios']], ['numeros', ['negocios', 'tecnologia']], ['direito', ['direito']],
    ['educacao', ['educacao']], ['humanas', ['humanas']],
  ])('perfil "%s" cai na área certa', (nome, areas) => {
    const { sugestoes } = sugerir(demo(nome), CURSOS, DECISOES)
    expect(areas, sugestoes.map((s) => s.curso.nome).join(' · ')).toContain(sugestoes[0].curso.area)
    expect(sugestoes.length).toBeGreaterThanOrEqual(3)
    for (const s of sugestoes.slice(0, 3)) expect(s.porques.length, s.curso.nome).toBeGreaterThan(0)
  })

  it.each(TIPOS.map((t) => [t]))('quem só escolhe %s tem %s no topo do perfil', (t) => {
    const r: Respostas = Object.fromEntries(DECISOES.map((d) => [d.id, [...d.opcoes].sort((a, b) => (b.tipos[t] ?? 0) - (a.tipos[t] ?? 0)).slice(0, 1).map((o) => o.id)]))
    expect(perfil(r, DECISOES).ordem[0]).toBe(t)
  })

  it('fuzz: quase todo curso aparece para alguém e nenhum domina', () => {
    let semente = 23
    const aleatorio = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
    const aparece = new Set<string>()
    const primeiro = new Map<string, number>()
    const N = 4000
    for (let i = 0; i < N; i++) {
      const r: Respostas = Object.fromEntries(DECISOES.map((d) => [d.id, [...d.opcoes].sort(() => aleatorio() - 0.5).slice(0, d.escolhas ?? 1).map((o) => o.id)]))
      const { sugestoes } = sugerir(r, CURSOS, DECISOES)
      primeiro.set(sugestoes[0].curso.id, (primeiro.get(sugestoes[0].curso.id) ?? 0) + 1)
      for (const s of sugestoes) aparece.add(s.curso.id)
    }
    expect(aparece.size / CURSOS.length).toBeGreaterThan(0.85)
    for (const [id, n] of primeiro) expect(n / N, id).toBeLessThan(0.15)
  }, 30000)

  it('o resumo do Wrapped fica completo e a pergunta final não vira escolha marcante', () => {
    for (const nome of Object.keys(PERFIS_UNI)) {
      const r = resumir(demo(nome), CURSOS, DECISOES)
      expect(r.marcantes).toHaveLength(3)
      expect(r.decisoes).toBe(15)
      for (const m of r.marcantes) expect(m.id).not.toMatch(/^q15-/)
      expect(r.outroLado?.porque ?? '').not.toMatch(/imaginou/)
    }
  })
})

describe('comparar com um amigo', () => {
  it('o convite do teste rápido volta com as mesmas escolhas e a mesma edição', () => {
    const respostas = demo('direito')
    const c = decodificar(codificar({ nome: 'Ana Souza', personagem: 'lia', respostas, edicao: 'uni' }))
    expect(c).toEqual({ nome: 'Ana', personagem: 'lia', respostas, edicao: 'uni' })
  })
})
