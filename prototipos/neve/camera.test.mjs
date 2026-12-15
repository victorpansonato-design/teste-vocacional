import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Run, handling, road } from './run.ts'
import { Travessia } from './travessia.ts'
import { shot, giro, Follow, tetoPergunta, cameraRig } from './enquadramento.ts'
import { postura, encolhe, proporcao, saltos, manobra } from './poses.ts'

const aspects = [320 / 720, 390 / 844, 320 / 568]
// Angular step on the circle: a flip that resets by a whole turn is no step.
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
// Rotated silhouette of the cel, in viewport fractions: vertical and half width.
function silhouette(v, aspect) {
  const w = proporcao(v.sheet, v.frame), c = Math.abs(Math.cos(v.roll)), s = Math.abs(Math.sin(v.roll))
  const half = (c + w * s) * v.h / 2
  return { top: v.y - half, bottom: v.y + half, width: (w * c + s) * v.h / 2 / aspect }
}
// The same projection world.ts builds, to read where the board really lands.
function project(r, c, aspect) {
  const cam = new T.PerspectiveCamera(c.fov, aspect, 0.1, 2000)
  cam.position.set(c.x, c.y, -c.behind)
  cam.rotation.set(-c.aim, -c.yaw, c.roll, 'YXZ')
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  cam.projectionMatrix.elements[8] = c.pan
  const p = new T.Vector3(r.x, r.y, -r.s).project(cam)
  return { x: (1 + p.x) / 2, y: (1 - p.y) / 2 }
}
// Plays the three worlds with a steady weave, answering every decision.
function travessia(each, answer = () => 1) {
  const viagem = new Travessia()
  for (let i = 0; i < 40000 && !viagem.fim; i++) {
    const r = viagem.atual
    r.input = Math.sin(r.age * 1.1)
    r.tick(1 / 120)
    each(r, viagem)
    if (r.waiting) assert.ok(r.choose(answer(r)))
    if (r.done && !viagem.fim) assert.ok(viagem.proximo())
  }
  assert.ok(viagem.fim)
  return viagem
}

test('a câmera da pista e o giro do estúdio são contínuos nas três escolhas', () => {
  for (const aspect of aspects) {
    for (const pick of [0, 1, 2]) {
      for (const reduced of [true, false]) {
        const run = new Run(), cam = new Follow()
        const poses = new Set()
        let last = 0, lastH, lastRoll, maxSpin = 0
        for (let i = 0; i <= 6000 && !run.done; i++) {
          run.input = Math.sin(i / 96)
          run.tick(1 / 120)
          const v = shot(run, aspect, reduced)
          poses.add(v.sheet + v.frame)
          if (reduced) assert.equal(v.roll, 0)
          const camera = cam.sample(run, v, reduced, 1/120)
          assert.ok(Object.values(camera).every(Number.isFinite))
          const box = silhouette(v, aspect)
          assert.ok(box.top > 0.01 && box.bottom < 0.92, `corte vertical ${run.t} ${box.top} ${box.bottom}`)
          assert.ok(box.width < 0.49, `corte lateral ${run.t} ${box.width}`)
          if (reduced) assert.equal(camera.roll, 0)
          const angle = giro(run, reduced)
          maxSpin = Math.max(maxSpin, angle)
          assert.ok(Math.abs(last-angle)<.1)
          if (lastH) assert.ok(Math.abs(lastH-v.h)<.01, `altura ${run.t}`)
          // Up to ~2.3 turns per second at the fastest point of a flip.
          if (lastRoll !== undefined) assert.ok(turn(v.roll, lastRoll) < 0.13, `giro ${run.t}`)
          lastH = v.h
          lastRoll = v.roll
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
        // A run that does not hand over still ends on the celebration pose.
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

test('poses: carga, decolagem, troca e pouso não saltam no giro nem na flexão do rig', () => {
  for (const pick of [0, 1, 2]) {
    const r = new Run()
    let p, q, crouch = 0
    while (!r.done) {
      r.input = Math.sin(r.age * 1.3)
      r.tick(1 / 120)
      if (r.waiting) r.choose(pick)
      const v = shot(r, 390 / 844, false), k = postura(r, v, false)
      crouch = Math.max(crouch, k.flex * k.carga)
      if (p) {
        if (r.t >= 13.9 && r.t <= 14.9) assert.ok(Math.abs(v.y - p.y) < 0.012, 'decolagem ' + r.t)
        assert.ok(turn(v.roll, p.roll) < 0.13, `roll ${r.t} ${p.sheet}${p.frame}>${v.sheet}${v.frame}`)
        assert.ok(Math.abs(k.flex - q.flex) < 0.035, `flex ${r.t}`)
        // The pop is quick, but the hip never steps: under 1.2% of the cel per tick, even at touchdown.
        assert.ok(Math.abs(encolhe(r, v, k) - q.tuck) < 0.012, `quadril ${r.t}`)
      }
      p = v; q = { ...k, tuck: encolhe(r, v, k) }
    }
    // The crouch before the lip is visible on the rig, not hidden by the air fade.
    assert.ok(crouch > 0.6, 'carga ' + crouch)
  }
})

test('cada mundo salta com personalidade própria: impulso, arco, manobra e pouso', () => {
  const worlds = [[], [], []]
  travessia((r) => {
    if (r.t < 12 || r.t > 21) return
    const v = shot(r, 390 / 844, false)
    worlds[r.chapter].push({ t: r.t, v, m: manobra(r), waiting: r.waiting })
  })
  const turns = [], tweak = []
  for (const [chapter, frames] of worlds.entries()) {
    // Every flip really reaches its whole turn; every tweak reaches its lean.
    let whole = 0, lean = 0
    for (const m of saltos[chapter].movimentos) {
      const reach = Math.max(...frames.filter(f => f.t > m.de && f.t < m.ate).map(f => Math.abs(f.m.angulo)))
      if (m.voltas) {
        assert.ok(reach > 2 * Math.PI * 0.97, `volta ${chapter} ${reach}`)
        whole += Math.abs(m.voltas)
      } else lean = Math.max(lean, reach)
    }
    turns.push(whole)
    tweak.push(lean)
    // The arc reads on screen: lower at the lip, highest at the held question.
    const lip = frames.find(f => f.t >= 14.3).v, peak = frames.find(f => f.waiting).v
    assert.ok(lip.y - peak.y > 0.12, `arco ${chapter} ${lip.y} ${peak.y}`)
    // Each flip ends where the cel started: no trick is still turning at touchdown.
    const touchdown = frames.find(f => f.t >= 19.5)
    assert.equal(touchdown.m.angulo, 0)
    assert.equal(touchdown.m.envelope, 0)
  }
  assert.deepEqual(turns, [1, 1, 2])
  assert.ok(tweak[0] > 0.3 && tweak[1] > 0.38)
  // Different camera signatures: orbit side, lens height and lens width.
  const keys = ['orbita', 'mergulho', 'lente', 'holandes']
  for (const key of keys) assert.equal(new Set(saltos.map(s => s[key])).size, 3, key)
  assert.notDeepEqual(saltos[0].movimentos, saltos[1].movimentos)
})

test('a silhueta inteira cabe na tela durante os três saltos, em retrato estreito e largo', () => {
  for (const aspect of aspects) {
    for (const reduced of [false, true]) {
      const cam = new Follow()
      let last
      travessia((r) => {
        const v = shot(r, aspect, reduced), c = cam.sample(r, v, reduced, 1 / 120)
        const box = silhouette(v, aspect)
        assert.ok(box.top > 0.01 && box.bottom < 0.92, `vertical ${r.chapter} ${r.t} ${box.top} ${box.bottom}`)
        assert.ok(box.width < 0.49, `lateral ${r.chapter} ${r.t} ${box.width}`)
        // The lens never digs into the slope during the low hero angles.
        assert.ok(c.y > road(c.behind, c.x - r.center(c.behind)) + 1.3, `chão ${r.chapter} ${r.t}`)
        if (last && last.chapter === r.chapter) {
          assert.ok(Math.abs(v.h - last.h) < 0.01, `altura ${r.chapter} ${r.t}`)
          assert.ok(turn(v.roll, last.roll) < 0.13, `giro ${r.chapter} ${r.t}`)
        }
        last = { chapter: r.chapter, h: v.h, roll: v.roll }
      })
    }
  }
})

test('nas 8 perguntas Lia inteira fica acima de 41% da altura, conferido na projeção real', () => {
  for (const aspect of aspects) {
    const cam = new Follow(), seen = []
    travessia((r) => {
      const v = shot(r, aspect, false), c = cam.sample(r, v, false, 1 / 120)
      if (!r.waiting) return
      // Settle the damped camera on the held frame, as the player sees it.
      for (let i = 0; i < 240; i++) cam.sample(r, v, false, 1 / 120)
      const settled = cam.sample(r, v, false, 1 / 120)
      const board = project(r, settled, aspect)
      const box = silhouette(v, aspect)
      const expected = v.fly > 0.5 ? v.y + v.h / 2 : v.tail
      assert.ok(Math.abs(board.y - expected) < 0.02, `prancha ${r.indice} ${board.y} ${expected}`)
      assert.ok(Math.abs(board.x - 0.5) < 0.12, `centro ${r.indice} ${board.x}`)
      // Rotated cel around the projected board point.
      const bottom = board.y - v.h / 2 + (box.bottom - v.y)
      assert.ok(box.bottom <= tetoPergunta + 0.001, `pergunta ${r.indice} ${box.bottom}`)
      assert.ok(bottom <= 0.41 + 0.01, `projeção ${r.indice} ${bottom}`)
      assert.ok(box.top > 0.02, `topo ${r.indice} ${box.top}`)
      seen.push(r.indice)
      void c
    })
    assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7])
  }
})

test('passagens entre mundos: sem pose de chegada, sem zoom de reinício; o Porto mantém o final', () => {
  const ends = [], starts = []
  let previous
  travessia((r) => {
    const v = shot(r, 390 / 844, false)
    if (r.passagem) {
      assert.equal(v.final, 0)
      if (r.t >= 29.2) assert.equal(v.sheet + v.frame, 'troca' + (3 + r.pick))
    }
    if (r.chapter > 0) assert.equal(v.begin, 0)
    if (previous && previous.chapter !== r.chapter) starts.push({ before: previous.v, after: v, r })
    if (r.done) ends.push({ chapter: r.chapter, v, passagem: r.passagem })
    previous = { chapter: r.chapter, v }
  })
  assert.deepEqual(ends.map(e => e.passagem), [true, true, false])
  assert.equal(ends[2].v.final, 1)
  assert.equal(ends[2].v.sheet + ends[2].v.frame, 'troca' + ends[2].v.frame)
  for (const { before, after } of starts) {
    // The rider keeps the riding size and line across the portal: no zoom in.
    assert.ok(Math.abs(after.h - before.h) < 0.03, `tamanho ${before.h} ${after.h}`)
    assert.ok(Math.abs(after.tail - before.tail) < 0.03, `linha ${before.tail} ${after.tail}`)
    assert.equal(after.sheet, 'troca')
  }
  assert.equal(starts.length, 2)
  // The atelier spin closes only on the last course.
  const r = new Run()
  r.t = 30
  assert.ok(giro(r, false) > 3.9)
})

test('a câmera acompanha a descida a ~35 m/s sem estalos, com quadros lentos e turbo', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
    const r = new Run(), cam = new Follow()
    let last, fastest = 0
    r.turboTime = 2
    while (!r.done) {
      r.input = Math.sin(r.age * 0.9)
      for (let i = 0; i < Math.round(dt * 120); i++) {
        r.tick(1 / 120)
        if (r.waiting) r.choose(0)
      }
      const v = shot(r, 390 / 844, false), c = cam.sample(r, v, false, dt)
      fastest = Math.max(fastest, r.forward)
      assert.ok(c.behind < r.s && r.s - c.behind < 14, `atrás ${r.t}`)
      assert.ok(c.fov > 44 && c.fov < 80, `fov ${c.fov}`)
      if (last && !r.flying) {
        // The lens moves with the board, never more than the board itself plus damping.
        const step = Math.hypot(c.x - last.x, c.behind - last.behind)
        assert.ok(step < r.forward * dt * 1.6 + 0.4, `salto de câmera ${r.t} ${step}`)
        assert.ok(Math.abs(c.yaw - last.yaw) < 0.06 + dt, `yaw ${r.t}`)
      }
      last = c
    }
    assert.ok(fastest > 33, 'velocidade ' + fastest)
  }
  assert.ok(cameraRig.anticipation * handling.cruise > 20)
})

test('movimento reduzido: sem manobra, sem rolagem e sem soco de lente', () => {
  const viagem = travessia((r) => {
    const v = shot(r, 390 / 844, true)
    assert.equal(v.roll, 0)
    assert.equal(v.spinning, 0)
    const k = postura(r, v, true)
    assert.equal(k.flex, 0)
    assert.equal(k.carga, 0)
  })
  assert.equal(viagem.respostas.length, 8)
})
