import { describe, expect, it } from 'vitest'
import { codificar, decodificar } from './convite'
import { comparar } from './comparar'
import { PERFIS_DEMO, respostasDemo, resumir } from './resumo'

describe('jogue e compare comigo', () => {
  it.each(Object.keys(PERFIS_DEMO))('o link de "%s" volta com as mesmas escolhas', (perfil) => {
    const respostas = respostasDemo(perfil)
    const c = decodificar(codificar({ nome: 'Ana Júlia Souza', personagem: 'lia', respostas }))
    expect(c).not.toBeNull()
    expect(c!.respostas).toEqual(respostas)
    expect(c!.nome).toBe('Ana') // só o primeiro nome viaja
    expect(c!.personagem).toBe('lia')
  })

  it('o link é curto e não leva nada além de nome, personagem e escolhas', () => {
    const codigo = codificar({ nome: 'Ana', personagem: 'caio', respostas: respostasDemo('tecnologia') })
    expect(codigo.length).toBeLessThan(90)
    expect(codigo).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('recusa links quebrados ou adulterados', () => {
    expect(decodificar('lixo')).toBeNull()
    expect(decodificar('')).toBeNull()
    const ok = codificar({ nome: 'Ana', personagem: 'caio', respostas: respostasDemo('saude') })
    expect(decodificar(ok.slice(0, -6))).toBeNull()
    const mau = btoa(JSON.stringify({ n: 'X', p: 'bowser', r: '0.0.0.0.0.0.0.0.0' }))
    expect(decodificar(mau)).toBeNull()
  })

  it('a mesma pessoa tem 100% de sintonia; perfis opostos, menos', () => {
    const saude = resumir(respostasDemo('saude'))
    const tec = resumir(respostasDemo('tecnologia'))
    const igual = comparar(saude, saude)
    expect(igual.sintonia).toBe(100)
    expect(igual.emComum.length).toBe(2)
    const diferente = comparar(saude, tec)
    expect(diferente.sintonia).toBeLessThan(igual.sintonia)
    expect(diferente.cursoDaDupla).not.toBeNull()
  })
})
