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
          ciclo: [2, 3],
          pista: [1, 2, 3],
          voo: [0, 1, 2],
          troca: [pick, pick + 3],
          retorno: [pick, pick + 3],
          curva: [pick, pick + 3],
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
      assert.equal(seen.size, 7)
      assert.equal(shot(run, aspect, false).frame, pick)
    }
  }
})
