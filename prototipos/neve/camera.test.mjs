import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from './run.ts'
import { shot, giro, Follow } from './enquadramento.ts'

test('a câmera da pista e o giro do estúdio são contínuos nas três escolhas', () => {
  for (const aspect of [320 / 720, 390 / 844, 9 / 16]) {
    for (const pick of [0, 1, 2]) {
      for (const reduced of [true, false]) {
        const run = new Run(), cam = new Follow()
        const poses = new Set()
        let last = 0, lastH, maxSpin = 0
        for (let i = 0; i <= 3602 && !run.done; i++) {
          run.input = Math.sin(i / 96)
          run.tick(1 / 120)
          const v = shot(run, aspect, reduced)
          poses.add(v.sheet + v.frame)
          if (reduced) assert.equal(v.roll, 0)
          const camera = cam.sample(run, v, reduced, 1/120)
          assert.ok(Object.values(camera).every(Number.isFinite))
          assert.ok(v.y - v.h / 2 > 0.01 && v.y + v.h / 2 < 0.91)
          if (reduced) assert.equal(camera.roll, 0)
          const angle = giro(run, reduced)
          maxSpin = Math.max(maxSpin, angle)
          assert.ok(Math.abs(last-angle)<.1)
          if (lastH) assert.ok(Math.abs(lastH-v.h)<.01)
          lastH = v.h
          last = angle
          if (run.waiting) {
            assert.equal(v.sheet, 'voo')
            assert.equal(v.frame, 2)
            run.choose(pick)
          }
        }
        assert.ok(run.done && maxSpin > 3.9)
        assert.equal(run.pick, pick)
        assert.deepEqual([...poses], [
          'partida0', 'voo0', 'voo1', 'voo2', 'troca' + pick, 'retorno' + pick, 'troca' + (3 + pick),
        ])
        assert.equal(shot(run, aspect, reduced).frame, pick)
      }
    }
  }
})

test('inverter o joystick mantém a altura e o deslocamento lateral da câmera contínuos', () => {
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
      assert.ok(Math.abs(v.roll - previous.roll) < 0.025)
      assert.ok(Math.abs(v.h - previous.h) < 0.003)
      assert.ok(Math.abs(v.pan - previous.pan) < 0.025)
    }
    if (v.lean < -0.54) left = true
    if (v.lean > 0.51) right = true
    previous = v
  }
  assert.ok(left && right)
})
