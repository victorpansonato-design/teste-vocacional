import test from 'node:test'
import assert from 'node:assert/strict'
import { Travessia, desafios } from './travessia.ts'
import { apagarTrecho, gravarTrecho, recuperarTrecho } from './retomada.ts'

function armazenamento(t, acesso) {
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: acesso })
  t.after(() => {
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else delete globalThis.localStorage
  })
}

function navegador(t) {
  const dados = new Map([['altitude.colecao.v1', 'coleção'], ['tv-anchieta:partida', 'prédio']])
  const escritas = []
  armazenamento(t, () => ({
    getItem: k => dados.get(k) ?? null,
    setItem(k, valor) { escritas.push(k); dados.set(k, valor) },
    removeItem: k => dados.delete(k),
  }))
  return { dados, escritas }
}

function seguirCoroas(r) {
  const c = r.coins.find(c => !c.got && c.s + 1 > r.s)
  return c ? Math.max(-1, Math.min(1, (c.x - r.offset) * 1.2 - r.velocity * .16)) : 0
}

for (const modo of ['casual', 'desafio', 'assistida']) {
  test(modo + ' recupera as oito confirmações e duas transições sem repetir decisões nem conquistas', t => {
    const { dados, escritas } = navegador(t)
    const anteriores = new Map(dados)
    const respostas = [2, 1, 0, 1, 2, 0, 2, 1]
    let viagem = new Travessia(), manobras = 0, serieLocal = 0, melhorLocal = 0, pontos = 0
    const salvarEReabrir = () => {
      assert.equal(gravarTrecho(viagem, modo, manobras, serieLocal, melhorLocal), true)
      const retorno = recuperarTrecho()
      assert.deepEqual(retorno, { viagem, modo, manobras, serieLocal, melhorLocal })
      assert.notEqual(retorno.viagem, viagem)
      viagem = retorno.viagem
      assert.equal(viagem.atual.waiting, false)
      assert.equal(viagem.atual.choose(1), false)
      for (const r of viagem.trechos) {
        for (const [i, evento] of r.eventos.entries()) assert.equal(evento.desafio, desafios[r.chapter][i])
      }
      assert.equal(escritas.length, ++pontos)
    }

    for (let i = 0; i < 120 * 100 && !viagem.fim; i++) {
      const r = viagem.atual
      if (r.waiting) {
        r.tick(120)
        assert.equal(r.choose(respostas[r.indice]), true)
        salvarEReabrir()
        continue
      }
      if (r.done) {
        assert.ok(viagem.proximo())
        serieLocal = melhorLocal = 0
        salvarEReabrir()
        continue
      }
      if (modo !== 'assistida' && r.janelaManobra && r.t >= [16.7, 17.3, 18.45][r.chapter]) {
        assert.ok(r.manobrar())
        manobras++
      }
      const score = r.score
      r.input = modo === 'assistida' ? 0 : modo === 'desafio' ? seguirCoroas(r) : r.s < 600 ? -1 : 0
      r.tick(1/120)
      if (r.score > score) {
        serieLocal = Math.min(serieLocal + 1, r.streak)
        melhorLocal = Math.max(melhorLocal, serieLocal)
      }
    }
    assert.ok(viagem.fim)
    assert.deepEqual(viagem.respostas, respostas)
    assert.equal(pontos, 10)
    assert.equal(manobras, modo === 'assistida' ? 0 : 3)
    if (modo === 'desafio') {
      assert.equal(viagem.coroas, 120)
      assert.equal(viagem.melhor, 120)
      assert.ok(viagem.trechos.every(r => r.metaCumprida))
      assert.deepEqual(viagem.trechos.map(r => r.pouso), ['bom', 'perfeito', 'normal'])
    }
    assert.equal(gravarTrecho(viagem, modo, manobras, serieLocal, melhorLocal), false)
    apagarTrecho()
    assert.deepEqual(dados, anteriores)
    assert.equal(recuperarTrecho(), null)
  })
}

function primeiraEscolha() {
  const viagem = new Travessia(), r = viagem.atual
  for (let i = 0; i < 120 * 30 && !r.waiting; i++) r.tick(1/120)
  assert.ok(r.choose(0))
  return viagem
}

test('não substitui o último ponto seguro na curva, durante uma escolha ou com parâmetros inválidos', t => {
  navegador(t)
  const viagem = primeiraEscolha()
  assert.equal(gravarTrecho(viagem, 'casual', 0, 1, 2), true)
  const anterior = recuperarTrecho()
  assert.equal(gravarTrecho(viagem, 'outro', 0, 1, 2), false)
  assert.equal(gravarTrecho(viagem, 'casual', 0, 3, 2), false)
  const r = viagem.atual
  r.tick(1/120)
  assert.equal(gravarTrecho(viagem, 'casual', 0, 1, 2), false)
  for (let i = 0; i < 120 * 30 && !r.waiting; i++) r.tick(1/120)
  assert.ok(r.waiting)
  assert.equal(gravarTrecho(viagem, 'casual', 0, 1, 2), false)
  assert.deepEqual(recuperarTrecho(), anterior)
})

test('recusa versões, marcos, física, conquistas e contagens inválidos sem copiar objetos externos', t => {
  const { dados, escritas } = navegador(t)
  const viagem = primeiraEscolha()
  assert.ok(gravarTrecho(viagem, 'desafio', 0, 1, 2))
  const chave = escritas[0], original = dados.get(chave)
  for (const bruto of ['{', 'null', '[]', '{}', '0', ' '.repeat(17000) + original]) {
    dados.set(chave, bruto)
    assert.equal(recuperarTrecho(), null)
  }
  for (const alterar of [
    d => d.versao++, d => d.trechos = [], d => d.trechos.push(d.trechos[0]),
    d => d.modo = 'livre', d => d.serieLocal = -1, d => d.melhorLocal = 41, d => d.manobras = .5,
    d => d.manobras = 1, (_, r) => r.coroas.fill(false),
    (_, r) => r.t = 99, (_, r) => r.respostas = [3], (_, r) => r.respostas = ['1'],
    (_, r) => r.fisica.offset = 500, (_, r) => r.fisica.forward = null, (_, r) => delete r.fisica.steer,
    (_, r) => r.coroas.push(true), (_, r) => r.coroas[0] = 1, (_, r) => r.eventos[0] = {},
    (_, r) => r.atalhos = 9, (_, r) => r.acesas = [0], (_, r) => r.manobra = 17, (_, r) => r.pouso = 'bom',
  ]) {
    const d = JSON.parse(original)
    alterar(d, d.trechos[0])
    dados.set(chave, JSON.stringify(d))
    assert.equal(recuperarTrecho(), null, String(alterar))
  }
  const d = JSON.parse(original)
  Object.assign(d.trechos[0], { pick: 2, score: 40, tick: 'inválido', coins: [] })
  d.trechos[0].fisica.constructor = 'inválido'
  dados.set(chave, JSON.stringify(d))
  assert.deepEqual(recuperarTrecho().viagem, viagem)
  assert.equal(escritas.length, 1)
})

test('tolera armazenamento ausente, bloqueado ou sem espaço', t => {
  const falhar = () => { throw new Error('indisponível') }
  let acesso
  armazenamento(t, () => acesso())
  const viagem = primeiraEscolha()
  for (acesso of [() => undefined, falhar, () => ({ getItem: falhar, setItem: falhar, removeItem: falhar })]) {
    assert.equal(gravarTrecho(viagem, 'assistida', 0, 1, 2), false)
    assert.equal(recuperarTrecho(), null)
    assert.doesNotThrow(apagarTrecho)
    assert.deepEqual(viagem.respostas, [0])
  }
})
