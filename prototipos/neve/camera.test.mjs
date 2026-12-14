import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from './run.ts'
import { shot } from './enquadramento.ts'

test('poses válidas, sem cortes verticais, em cada roupa e proporção', () => {
  for (const aspect of [320 / 720, 390 / 844, 9 / 16]) {
    for (const pick of [0, 1, 2]) {
      const run = new Run()
      const seen = new Set()
      for (let i = 0; i <= 3602; i++) {
        run.input = Math.sin(i / 96)
        run.tick(1 / 120)
        const v = shot(run, aspect, false)
        seen.add(v.sheet)
        const allowed = {
          partida: [0],
          voo: [0, 1, 2],
          troca: [pick, pick + 3],
          retorno: [pick],
        }
        assert.ok(allowed[v.sheet].includes(v.frame))
        assert.ok(v.y - v.h / 2 > 0.01 && v.y + v.h / 2 < 0.91)
        assert.equal(shot(run, aspect, true).roll, 0)
        if (run.waiting) {
          assert.equal(v.sheet, 'voo')
          assert.equal(v.frame, 2)
          run.choose(pick)
        }
      }
      assert.ok(run.done)
      assert.deepEqual([...seen], ['partida', 'voo', 'troca', 'retorno'])
      assert.equal(shot(run, aspect, false).frame, pick)
    }
  }
})

test('inverter o joystick não troca o desenho nem dá um salto de altura no chão', () => {
  const r = new Run()
  let previous, left = false, right = false
  while (!r.done) {
    r.input = Math.floor(r.age * 1.6) % 2 ? -1 : 1
    r.tick(1 / 120)
    if (r.waiting) r.choose(2)
    const v = shot(r, 390 / 844, false)
    if (r.flying || r.t >= 29.16) {
      previous = undefined
      continue
    }
    if (previous) {
      assert.equal(v.sheet, previous.sheet)
      assert.equal(v.frame, previous.frame)
      assert.ok(Math.abs(v.h - previous.h) < 0.003)
      assert.ok(Math.abs(v.roll - previous.roll) < 0.025)
    }
    if (v.lean < -0.54) left = true
    if (v.lean > 0.51) right = true
    previous = v
  }
  assert.ok(left && right)
})
