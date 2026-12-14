import test from 'node:test'
import assert from 'node:assert/strict'

let instancia = 0
const carregar = () => import(`./colecao.ts?teste=${++instancia}`)
function navegador(t, storage) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: storage })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
}

test('preserva recordes independentes e conjuntos sem identificar o jogador', async t => {
  const dados = new Map([['outro', 'intacto']])
  navegador(t, () => ({
    getItem: k => dados.get(k) ?? null,
    setItem: (k, v) => dados.set(k, v),
    removeItem: k => dados.delete(k),
  }))
  const { registrarConquista } = await carregar()
  registrarConquista(0, 12, 10)
  registrarConquista(0, 20, 6)
  registrarConquista(2, 0, 0)
  const esperado = [{ score: 20, best: 10 }, null, { score: 0, best: 0 }]
  assert.deepEqual([...dados.values()], ['intacto', JSON.stringify(esperado)])
  const outra = await carregar()
  assert.deepEqual(outra.lerColecao().recordes, esperado)
  assert.equal(outra.apagarHistorico(), true)
  assert.deepEqual([...dados.entries()], [['outro', 'intacto']])
  assert.deepEqual((await carregar()).lerColecao().recordes, [null, null, null])
})

test('recupera dados válidos e ignora índices e resultados inválidos', async t => {
  let raw = '{'
  navegador(t, () => ({ getItem: () => raw, setItem: (_, v) => { raw = v } }))
  const { lerColecao, registrarConquista } = await carregar()
  assert.deepEqual(lerColecao().recordes, [null, null, null])
  raw = '[{"score":30,"best":30,"extra":1},{"score":4,"best":5},false,{}]'
  for (const args of [[-1, 3, 3], [3, 4, 1], [1.5, 1, 1], [1, 31, 0], [1, 4, 5], [1, 1, -1], [2, NaN, 1], [2, 4, 1.2]]) {
    registrarConquista(...args)
  }
  assert.deepEqual(lerColecao().recordes, [{ score: 30, best: 30 }, null, null])
  registrarConquista(2, 2, 1)
  assert.deepEqual(JSON.parse(raw), [{ score: 30, best: 30 }, null, { score: 2, best: 1 }])
})

for (const bloqueado of [true, false]) {
  test(bloqueado ? 'continua em memória se o acesso falhar' : 'mantém recordes quando falta espaço', async t => {
    const falha = () => { throw new Error('indisponível') }
    navegador(t, bloqueado ? falha : () => ({
      getItem: () => '[null,{"score":6,"best":4}]', setItem: falha, removeItem: falha,
    }))
    const { registrarConquista, lerColecao, apagarHistorico } = await carregar()
    registrarConquista(1, 5, 5)
    registrarConquista(1, 3, 2)
    assert.equal(lerColecao().temporaria, true)
    assert.deepEqual(lerColecao().recordes[1], { score: bloqueado ? 5 : 6, best: 5 })
    assert.equal(apagarHistorico(), false)
    assert.deepEqual(lerColecao().recordes, [null, null, null])
  })
}
