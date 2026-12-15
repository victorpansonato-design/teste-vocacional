import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PhysicsClock,
  Run,
  curve,
  road,
  surface,
  gradients,
  halfRoad,
  lift,
  land,
  finish,
  flightY,
  handling,
} from './run.ts'
import { Follow, shot } from './enquadramento.ts'
import { pisteGeometry } from './neve.ts'

function simulate(fps, style) {
  const run = new Run(),
    clock = new PhysicsClock(),
    follow = new Follow()
  let contact = 0,
    peak = 0,
    lo = 1,
    hi = 0,
    previous,
    delta = 0
  const positions = []
  for (let frame = 0; frame < fps * 36; frame++) {
    const second = Math.floor(frame / fps)
    run.input = style === 0 ? 0 : style === 1 ? 1 : [1, -1, 0, -1, 1, 0][second % 6]
    if (second >= 18 && run.waiting) assert.ok(run.choose(style))
    clock.advance(1 / fps, (dt) => {
      const airborne = run.flying
      run.tick(dt)
      if (!airborne && run.flying) {
        peak = run.age
        assert.ok(Math.abs(run.offset) < 0.03)
        assert.ok(Math.abs(run.y - surface(lift, 0)) < 0.001)
      }
      if (airborne && !run.flying) {
        contact++
        assert.equal(run.s, land)
        assert.ok(Math.abs(run.y - flightY(1)) < 0.001)
        assert.equal(run.impulse, 1)
      }
      assert.ok(run.forward <= handling.limit && Math.abs(run.offset) <= halfRoad(run.s) - 1.84)
      if (run.flying) assert.ok(run.y >= road(run.s, run.offset) - 0.001)
      else assert.equal(run.y, surface(run.s, run.offset))
    })
    const pose = shot(run, 390 / 844, false)
    const cam = follow.sample(run, pose, false, 1 / fps)
    assert.ok(cam.y > surface(cam.behind, cam.x - curve(cam.behind)) + 0.6)
    if (previous) delta = Math.max(delta, Math.abs(cam.aim - previous.aim), Math.abs(cam.yaw - previous.yaw))
    previous = cam
    if (run.t > 4 && run.t < 12) {
      lo = Math.min(pose.h, lo)
      hi = Math.max(pose.h, hi)
    }
    if ((frame + 1) % fps === 0) positions.push([run.s, run.offset, run.y, run.score, run.pick])
  }
  assert.equal(contact, 1)
  assert.equal(run.s, finish)
  assert.equal(run.pick, style)
  assert.ok(lo >= 0.18 && hi <= 0.24)
  assert.ok(delta < 0.07, 'camera delta ' + delta)
  return { positions, peak }
}
test('mesma trajetória, coleta e pouso a 30, 60, 90, 120 e 144 Hz', () => {
  for (const style of [0, 1, 2]) {
    const expected = simulate(120, style)
    for (const fps of [30, 60, 90, 144]) assert.deepEqual(simulate(fps, style), expected)
  }
})
test('aceleração, troca de borda, inércia, assistência e recuperação da lateral', () => {
  const r = new Run()
  for (let i = 0; i < 100; i++) r.tick(1 / 120)
  assert.ok(r.forward > handling.start)
  r.input = 1
  for (let i = 0; i < 48; i++) r.tick(1 / 120)
  assert.ok(r.velocity > 4 && r.edge > 0.8)
  r.input = -1
  r.tick(1 / 120)
  assert.ok(r.velocity > 0 && r.braking > 0)
  for (let i = 0; i < 90; i++) r.tick(1 / 120)
  assert.ok(r.velocity < 0 && r.edge < 0)
  r.offset = halfRoad(r.s)
  r.velocity = 3
  r.tick(1 / 120)
  assert.ok(r.velocity < 0)
  r.input = 0
  for (let i = 0; i < 540; i++) r.tick(1 / 120)
  assert.ok(Math.abs(r.offset) < 0.55)
})
test('malha, colisão e tangente da rampa concordam no percurso', () => {
  const { geo } = pisteGeometry()
  const { position, uv, normal } = geo.attributes
  let error = 0
  for (let i = 0; i < position.count; i++) {
    const s = uv.getY(i),
      x = uv.getX(i)
    const y = position.getY(i)
    assert.ok(Math.abs(road(s, x) - y) < 0.0001 && normal.getY(i) > 0)
    if (i % 81 === 80 || s >= finish || Math.abs(x) > 5.5) continue
    const mx = (x + uv.getX(i + 1)) / 2
    const my = (position.getY(i + 1) + position.getY(i + 81)) / 2
    error = Math.max(error, Math.abs(my - road(s + 0.5, mx)))
  }
  assert.ok(error < 0.025, 'erro da malha ' + error)
  assert.ok(
    Math.abs((flightY(0.00001) - flightY(0)) / (0.00001 * (land - lift)) - gradients(lift, 0).ds) < 0.0001,
  )
  assert.ok(Math.abs(surface(lift - 14, 0) - road(lift - 14, 0)) < 1e-6)
  geo.dispose()
})

test('a linha de 40 coroas é alcançável usando só a direção e uma confirmação', () => {
  for (const fps of [30, 60, 120]) for (const botoes of [false, true]) {
    const r = new Run(), clock = new PhysicsClock()
    let launch, wait, landing
    for (let frame = 0; !r.done && frame < fps * 35; frame++) {
      if (r.waiting) {
        wait = r.age
        r.choose(1)
      }
      const next = r.coins.find(c => !c.got && c.s + 1 > r.s)
      const want = next ? (next.x - r.offset) * 1.2 - r.velocity * 0.16 : 0
      // Two buttons give only -1, 0 or +1.
      r.input = botoes ? (want > 0.35 ? 1 : want < -0.35 ? -1 : 0) : Math.max(-1, Math.min(1, want))
      clock.advance(1 / fps, dt => {
        r.tick(dt)
        if (r.flying && !launch) launch = r.age
        if (r.impulse === 1) landing = r.age
      })
    }
    assert.ok(r.done)
    assert.equal(r.best, 40)
    assert.equal(r.score, 40)
    assert.ok(wait - launch < 1.3 && landing - wait < 2.6)
  }
})

test('rastro nasce no contato, segue a neve e não cruza o salto', async () => {
  const T = await import('three')
  const { rastro } = await import('./ambiente.ts')
  const scene = new T.Scene()
  const update = rastro(scene)
  const groove = scene.children.at(-1)
  const { position, color } = groove.geometry.attributes
  const r = new Run()
  let sawGap = false
  for (let frame = 0; !r.done && frame < 60 * 40; frame++) {
    if (r.waiting) r.choose(0)
    r.input = Math.sin(frame / 25)
    for (let k = 0; k < 2; k++) r.tick(1 / 120)
    update(r)
    const range = groove.geometry.drawRange.count / 6 + 1
    for (let i = 0; i + 1 < range; i++) {
      const a = color.getW(2 * i),
        b = color.getW(2 * i + 2)
      const da = Math.hypot(position.getX(2 * i) - position.getX(2 * i + 2), position.getZ(2 * i) - position.getZ(2 * i + 2))
      if (a > 0 && b > 0) assert.ok(da < 1.5, 'trecho visível longo ' + da)
      else if (da > 5) sawGap = true
    }
    if (!r.flying && range > 1) {
      const x = position.getX(0), z = position.getZ(0), y = position.getY(0)
      const s = -z
      assert.ok(Math.abs(y - surface(s, x - curve(s)) - 0.028) < 0.05)
    }
  }
  assert.ok(sawGap, 'o salto deve aparecer como junta invisível')
})

test('turbo, carga e coleta idênticos a 30, 60 e 120 Hz, com joystick ou dois botões', () => {
  const trace = (fps, botoes) => {
    const r = new Run(), clock = new PhysicsClock()
    const log = []
    let fim
    for (let frame = 0; !r.done && frame < fps * 35; frame++) {
      // The stick is read at 30 Hz for every display rate, so inputs match step for step.
      if (frame % (fps / 30) === 0) {
        const next = r.coins.find(c => !c.got && c.s + 1 > r.s)
        const want = next ? (next.x - r.offset) * 1.2 - r.velocity * 0.16 : 0
        r.input = botoes ? (want > 0.35 ? 1 : want < -0.35 ? -1 : 0) : Math.max(-1, Math.min(1, want))
      }
      clock.advance(1 / fps, dt => {
        const was = r.boosting
        if (r.waiting) r.choose(0)
        r.tick(dt)
        if (!was && r.boosting) log.push([r.s.toFixed(4), r.streak])
        // The finish is read on the physics step, not rounded to the display frame.
        if (r.done && fim === undefined) fim = r.age
      })
    }
    assert.equal(r.score, 40)
    return { log, age: fim.toFixed(4), turbo: r.turbo.toFixed(6) }
  }
  for (const botoes of [false, true]) {
    const expected = trace(120, botoes)
    assert.equal(expected.log.length, 8)
    for (const fps of [30, 60]) assert.deepEqual(trace(fps, botoes), expected)
  }
})
