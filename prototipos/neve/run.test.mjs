import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, land, finish, halfRoad, choices, gems } from './run.ts'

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
      step(r, 14)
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
  assert.ok(r.waiting && r.pick === -1 && r.score <= gems.length)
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
test('velocidade média da descida entre 34 e 36 m/s sem passar do limite', async () => {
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
  assert.ok(sum / n > 34 && sum / n < 36, 'média ' + sum / n)
})

// Steer towards the next coin: the same seeker the 40/40 test uses.
function seek(r) {
  const next = r.coins.find((c) => !c.got && c.s + 1 > r.s)
  r.input = next ? Math.max(-1, Math.min(1, (next.x - r.offset) * 1.2 - r.velocity * 0.16)) : 0
}
test('cinco coroas seguidas acendem um turbo suave de 1,4 s com +12% e a carga acompanha a sequência', async () => {
  const { turboRule } = await import('./run.ts')
  assert.deepEqual([turboRule.chain, turboRule.seconds, turboRule.gain], [5, 1.4, 0.12])
  const r = new Run()
  assert.deepEqual([r.turbo, r.charge, r.boosting], [0, 0, false])
  let lastCharge = 0,
    lit = 0,
    peak = 0,
    onSnow = 0,
    lastTurbo = 0,
    firstAt = -1
  while (!r.done) {
    if (r.waiting) r.choose(0)
    seek(r)
    const before = r.streak,
      t0 = r.t
    r.tick(1 / 120)
    assert.ok(r.turbo >= 0 && r.turbo <= 1 && r.charge >= 0 && r.charge < 1)
    assert.ok(Math.abs(r.turbo - lastTurbo) < 0.05, 'turbo sem saltos')
    lastTurbo = r.turbo
    if (r.streak > before) {
      if (r.streak % 5 === 0) {
        lit++
        assert.equal(r.charge, 0)
        assert.ok(r.boosting && r.turboTime === turboRule.seconds)
        if (firstAt < 0) firstAt = t0
      } else assert.ok(r.charge > lastCharge)
    }
    lastCharge = r.charge
    peak = Math.max(peak, r.turbo)
    if (r.boosting && !r.flying && !r.waiting) onSnow += 1 / 120
  }
  assert.equal(lit, gems.length / 5)
  assert.ok(firstAt > 0 && firstAt < 6, 'primeiro turbo cedo ' + firstAt)
  assert.ok(peak > 0.97)
  // Eight separate bursts; a chain never stacks beyond its own 1.4 s.
  assert.ok(onSnow > 8 * turboRule.seconds - 0.1 && onSnow <= 8 * turboRule.seconds + 0.02, 'tempo de turbo ' + onSnow)
})
test('o turbo acelera só no chão em +12% e pausa durante o voo e a pergunta', async () => {
  const { turboRule, peakTime } = await import('./run.ts')
  const a = new Run(),
    b = new Run()
  for (let i = 0; i < 600; i++) {
    a.tick(1 / 120)
    b.tick(1 / 120)
  }
  b.turboTime = 2
  b.turbo = 1
  const sa = a.s,
    sb = b.s
  a.tick(1 / 120)
  b.tick(1 / 120)
  const gain = (b.s - sb) / (a.s - sa)
  assert.ok(Math.abs(gain - (1 + turboRule.gain)) < 0.01, 'ganho ' + gain)
  assert.ok(Math.abs(b.speed / a.speed - (1 + turboRule.gain)) < 0.01)
  // Launch with turbo left: it holds through the air and the waiting question.
  const r = new Run()
  while (r.t < 13.9) r.tick(1 / 120)
  r.turboTime = 1.5
  r.turbo = 0.8
  while (!r.flying) r.tick(1 / 120)
  const held = [r.turboTime, r.turbo]
  while (!r.waiting) r.tick(1 / 120)
  for (let i = 0; i < 1200; i++) r.tick(1 / 120)
  assert.equal(r.t, peakTime)
  assert.deepEqual([r.turboTime, r.turbo], held)
  r.choose(2)
  while (r.flying) {
    r.tick(1 / 120)
    if (r.flying) assert.deepEqual([r.turboTime, r.turbo], held)
  }
  for (let i = 0; i < 300; i++) r.tick(1 / 120)
  assert.ok(r.turboTime === 0 && r.turbo < 0.6 && !r.boosting)
})
test('perder uma coroa zera a carga e o reinício começa sem turbo', () => {
  const r = new Run()
  while (r.streak < 3) {
    seek(r)
    r.tick(1 / 120)
  }
  assert.ok(Math.abs(r.charge - 0.6) < 1e-9)
  // Steer away from the next coin until it is missed.
  const target = r.coins.find((c) => !c.got)
  while (r.s <= target.s + 1.2) {
    r.input = target.x > r.offset ? -1 : 1
    r.tick(1 / 120)
  }
  assert.ok(!target.got)
  assert.equal(r.streak, 0)
  assert.equal(r.charge, 0)
  r.turboTime = 1
  r.turbo = 0.5
  const again = new Run()
  assert.deepEqual([again.turbo, again.turboTime, again.charge, again.boosting, again.streak], [0, 0, 0, false, 0])
})
