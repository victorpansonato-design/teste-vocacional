import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Travessia, Trecho, tempoManobra, linhasRapidas } from './travessia.ts'
import { instante } from './run.ts'
import { pilotoAutomatico, ecos } from './modos.ts'
import { interpretar, criarResultado, lerResultado } from './perfil.ts'
import { decisoes } from './interesses.ts'

function percorrer(alvo) {
  const viagem = new Travessia()
  do {
    const r = viagem.atual
    let realizou = false
    for (let i = 0; i < 6000 && !r.done; i++) {
      if (r.waiting) {
        assert.equal(r.manobrar(), false)
        assert.equal(r.choose(r.indice % 3), true)
      }
      if (alvo && !realizou && r.t >= alvo) {
        assert.equal(r.manobrar(), true)
        assert.equal(r.manobrar(), false)
        realizou = true
      }
      r.input = pilotoAutomatico(r)
      assert.ok(Math.abs(r.input) <= 1)
      r.tick(1 / 120)
    }
    assert.ok(r.done)
    assert.equal(r.manobrar(), false)
    assert.equal(realizou, !!alvo)
    assert.equal(r.metaCumprida, true)
  } while (viagem.proximo())
  assert.equal(viagem.fim, true)
  return viagem
}

test('o pouso reflete a execução em cada pista, sem mudar as oito escolhas', () => {
  for (const [tempo, nota] of [
    [0, 'normal'],
    [16.7, 'bom'],
    [17.5, 'perfeito'],
    [18.48, 'normal'],
  ]) {
    const v = percorrer(tempo)
    assert.deepEqual(
      v.trechos.map((t) => t.pouso),
      [nota, nota, nota],
    )
    assert.deepEqual(v.respostas, [0, 1, 2, 0, 1, 2, 0, 1])
    assert.equal(v.atual.lembrancas.length, 5)
  }
  const r = new Trecho(0)
  assert.ok(
    tempoManobra.abre < tempoManobra.ideal &&
      tempoManobra.ideal < tempoManobra.fimIdeal &&
      tempoManobra.fimIdeal < tempoManobra.fecha,
  )
  assert.equal(r.manobrar(), false)
})

test('as seis linhas rápidas exigem cruzar a faixa e concedem impulso sem inventar coroas', () => {
  for (const [pista, linhas] of linhasRapidas.entries()) {
    for (const linha of linhas)
      for (const dentro of [true, false]) {
        const r = new Trecho(pista)
        r.respostas.push(...r.pista.marcos.filter((m) => m < instante(linha.s - 14, r.passagem)).map(() => 0))
        r.t = instante(linha.s - 14, r.passagem)
        for (let i = 0; i < 240 && r.s < linha.s; i++) {
          r.offset = dentro ? linha.x : 0
          r.tick(1 / 120)
        }
        assert.ok(r.s >= linha.s)
        assert.equal(r.atalhos, Number(dentro))
        if (dentro) assert.equal(r.boost, 1)
        assert.equal(r.score, r.coins.filter((c) => c.got).length)
      }
  }
})

test('cada alternativa tem uma consequência e o perfil independe de todos os placares', () => {
  assert.equal(ecos.length, decisoes.length)
  for (const [i, d] of decisoes.entries()) assert.equal(new Set(ecos[i]).size, d.opcoes.length)
  const dados = criarResultado([0, 2, 1, 0, 2, 1, 0, 1])
  const leitura = interpretar(dados)
  assert.deepEqual(interpretar({ ...dados, coroas: 120, melhor: 120, manobras: 3, metas: 3 }), leitura)
  assert.equal(leitura.lembrancas.length, 3)
  assert.deepEqual(lerResultado(JSON.stringify(dados)), dados)
  assert.equal(lerResultado('{'), null)
  assert.equal(lerResultado(JSON.stringify({ ...dados, extras: [3] })), null)
  const locais = interpretar({ ...dados, ambientes: ['d9-laboratorio', 'd9-tribunal'] })
  assert.deepEqual(locais.destaques, leitura.destaques)
  assert.ok(locais.relacionados.some((c) => c.area === 'direito'))
})

test('as 6.561 travessias têm exemplos concretos para os 15 pares de interesses', () => {
  const exemplos = new Set()
  for (let n = 0; n < 3 ** 8; n++) {
    const respostas = [...n.toString(3).padStart(8, '0')].map(Number)
    const { combinacoes, destaques } = interpretar(criarResultado(respostas))
    assert.ok(combinacoes.length >= Math.max(1, (destaques.length * (destaques.length - 1)) / 2))
    for (const par of combinacoes) {
      assert.ok(par.exemplo && par.escolhas)
      exemplos.add(par.exemplo)
    }
  }
  assert.equal(exemplos.size, 15)
})
