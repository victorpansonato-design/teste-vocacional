import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Travessia, desafios } from './travessia.ts'
import { PhysicsClock, curve } from './run.ts'
import { pisteGeometry } from './neve.ts'

function descer(fps, estilo, opcao) {
  const viagem = new Travessia(), clock = new PhysicsClock()
  const ordem = []
  let segundos = 0
  do {
    const r = viagem.atual
    assert.equal(viagem.proximo(), false)
    for (let frame = 0; !r.done && frame < fps * 40; frame++) {
      if (r.waiting) {
        ordem.push(r.indice)
        const anterior = [r.t, r.x, r.y, r.score, r.turboTime]
        for (let i = 0; i < 360; i++) r.tick(1/120)
        assert.deepEqual([r.t, r.x, r.y, r.score, r.turboTime], anterior)
        for (const errado of [null, -1, 3, 0.2, NaN]) assert.equal(r.choose(errado), false)
        assert.equal(r.choose(opcao), true)
        assert.equal(r.choose(1), false)
      }
      const c = r.coins.find(c => !c.got && c.s + 1 > r.s)
      r.input = estilo ?? (c ? Math.max(-1, Math.min(1, (c.x - r.offset) * 1.2 - r.velocity * .16)) : 0)
      clock.advance(1/fps, dt => r.tick(dt))
      segundos += 1/fps
    }
    assert.ok(r.done)
    assert.equal(r.eventos.length, desafios[r.chapter].length)
    if (estilo == null) {
      assert.equal(r.score, 40, 'pista ' + r.chapter)
      assert.deepEqual(r.eventos.filter(e => !e.acertou), [])
    }
  } while (viagem.proximo())
  assert.equal(viagem.fim, true)
  assert.deepEqual(ordem, [0,1,2,3,4,5,6,7])
  assert.deepEqual(viagem.respostas, Array(8).fill(opcao))
  assert.ok(segundos < 85 && segundos > 50)
  return segundos
}
test('120 coroas e todos os desafios acessíveis sem atalhos', () => {
  for (const fps of [30, 60, 120]) descer(fps, null, 1)
})
test('oito escolhas sem tempo limite, independentes da destreza e das colisões', () => {
  for (const estilo of [-1, 0, 1]) for (const opcao of [0,1,2]) descer(60, estilo, opcao)
})
test('cada trilha muda a malha e a linha de câmera, sem deslocar a rampa', () => {
  const p = pisteGeometry()
  for (const n of [0,1,2,0]) {
    p.course(n)
    const { position, uv } = p.geo.attributes
    for (let i = 0; i < position.count; i += 7) {
      const s = -position.getZ(i)
      assert.ok(Math.abs(position.getX(i) - uv.getX(i) - curve(s, n)) < .00002)
      if (s >= 220 && s <= 302) assert.equal(curve(s, n), curve(s))
    }
  }
  p.geo.dispose()
})
