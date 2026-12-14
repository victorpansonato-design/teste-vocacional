import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, land, finish, halfRoad, choices } from './run.ts'

function step(r, seconds) {
  for (let i = 0; i < seconds * 120; i++) {
    const s = r.s
    r.tick(1 / 120)
    assert.ok(Number.isFinite(r.x + r.y) && r.s >= s && r.s <= finish)
    assert.ok(Math.abs(r.offset) <= halfRoad(r.s) - 1 + 0.001)
  }
}
test('salto seguro e escolhas únicas em qualquer estilo de jogo', () => {
  for (const input of [-1, 0, 1])
    for (const i of choices.keys()) {
      const r = new Run()
      assert.equal(r.choose(i), false)
      r.input = input
      if (input !== 0) {
        assert.ok(r.pop())
        assert.ok(r.power())
        assert.ok(!r.power())
      }
      step(r, 17)
      assert.ok(r.waiting)
      assert.ok(Math.abs(r.offset) < 0.15)
      const p = [r.x, r.y, r.s, r.score]
      step(r, 120)
      assert.deepEqual([r.x, r.y, r.s, r.score], p)
      assert.ok(!r.pop() && !r.power() && !r.choose(-1))
      assert.ok(r.choose(i))
      assert.equal(r.choose((i + 1) % 3), false)
      step(r, 3.5)
      assert.ok(r.s >= land && r.height < 0.001 && !r.flying)
      step(r, 11)
      assert.ok(r.done && r.s === finish && r.pick === i)
      assert.equal(r.score, r.coins.filter((c) => c.got).length)
    }
})
test('controle, impulso e recarga não atravessam a pergunta', () => {
  const r = new Run()
  for (let i = 0; i < 36 && !r.waiting; i++) {
    r.input = i % 2 ? -1 : 1
    r.power()
    r.pop()
    step(r, 0.5)
  }
  assert.ok(r.waiting && r.pick === -1 && r.score <= 30)
  assert.ok(r.choose(2))
  step(r, 15)
  assert.ok(r.done)
  const other = new Run()
  assert.deepEqual([other.t, other.pick, other.score, other.offset], [0, -1, 0, 0])
  assert.ok(other.coins.every((c) => !c.got))
})
