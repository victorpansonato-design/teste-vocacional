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

test('tempos da pergunta, do pouso e do fim ficam sinalizados', async () => {
  const { cues, peakTime, landingTime, endTime } = await import('./run.ts')
  assert.deepEqual(cues, { takeoff: 14, question: peakTime, landing: landingTime, end: endTime })
  const r = new Run()
  let landed = false
  while (!r.done) {
    if (r.waiting) {
      assert.equal(r.t, cues.question)
      r.choose(0)
    }
    const flying = r.flying
    r.tick(1 / 120)
    if (flying && !r.flying) {
      landed = true
      assert.ok(r.t >= cues.landing && r.t < cues.landing + 0.05)
    }
  }
  assert.ok(landed && r.t === cues.end)
})
test('inversão de direção responde rápido, sem teleporte, e a largada é suave', () => {
  const r = new Run()
  for (let i = 0; i < 360; i++) r.tick(1 / 120)
  r.input = 1
  for (let i = 0; i < 72; i++) r.tick(1 / 120)
  r.input = -1
  let zero = 0,
    step = 0
  for (let i = 1; i <= 120; i++) {
    const o = r.offset
    r.tick(1 / 120)
    step = Math.max(step, Math.abs(r.offset - o))
    if (!zero && r.velocity < 0) zero = i / 120
  }
  assert.ok(zero > 0 && zero < 0.17, 'inversão ' + zero)
  assert.ok(step < 0.11, 'passo lateral ' + step)
  const first = new Run()
  first.input = 1
  for (let i = 0; i < 120; i++) first.tick(1 / 120)
  assert.ok(first.offset > 2.5 && first.offset < 4.8, 'largada ' + first.offset)
})
test('velocidade média da descida entre 21,5 e 23,5 m/s sem passar do limite', async () => {
  const { handling } = await import('./run.ts')
  const r = new Run()
  let sum = 0,
    n = 0
  while (!r.done) {
    if (r.waiting) r.choose(1)
    r.tick(1 / 120)
    assert.ok(r.forward <= handling.limit)
    if (!r.flying && !r.waiting) {
      sum += r.forward
      n++
    }
  }
  assert.ok(sum / n > 21.5 && sum / n < 23.5, 'média ' + sum / n)
})
