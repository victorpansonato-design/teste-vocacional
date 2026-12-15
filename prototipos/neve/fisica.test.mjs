import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PhysicsClock, Run, cues, distance, endTime, finish, gems, handling, instante, land, landingTime, lift, linha,
  peakTime, rampHeight, rampLength, turboRule,
} from './run.ts'
import { Travessia, Trecho, bonus, desafios, pistas } from './travessia.ts'

// Reference before the faster descent: 454 m courses, 30 crowns, 23.5 m/s
// average forward speed on the snow, 20.1 s per course and 60.5 s in all.
const antes = { forward: 23.5, curso: 20.1, travessia: 60.5, finish: 454 }

// Two buttons only: -1, 0 or +1, read once per display frame.
function botoes(r) {
  const c = r.coins.find(c => !c.got && c.s + 1 > r.s)
  const want = c ? (c.x - r.offset) * 1.2 - r.velocity * 0.16 : -r.offset * 1.2 - r.velocity * 0.16
  return want > 0.35 ? 1 : want < -0.35 ? -1 : 0
}
function jogar(r, fps, estilo = botoes) {
  const clock = new PhysicsClock()
  let solo = 0, metros = 0, soma = 0, n = 0, total = 0, decolagem = 0, pouso = 0, maximo = 0
  for (let frame = 0; !r.done && frame < fps * 60; frame++) {
    if (r.waiting) r.choose(1)
    r.input = typeof estilo === 'function' ? estilo(r) : estilo
    assert.ok([-1, 0, 1].includes(r.input))
    clock.advance(1 / fps, dt => {
      if (r.done) return
      const s = r.s, ar = r.flying || r.waiting
      r.tick(dt)
      total += dt
      assert.ok(r.forward <= handling.limit + 1e-9)
      if (!ar && !r.flying && !r.waiting) {
        solo += dt
        metros += r.s - s
        soma += r.forward
        n++
        maximo = Math.max(maximo, r.forward)
      }
      if (!decolagem && r.flying) decolagem = total
      if (!pouso && r.t >= landingTime) pouso = total
    })
  }
  assert.ok(r.done)
  return { forward: soma / n, real: metros / solo, solo, total, decolagem, chegada: total - pouso, maximo }
}

test('velocidade média no solo entre 34 e 36 m/s (+45 a 50%) com dois botões a 30, 60 e 120 Hz', () => {
  for (const fps of [30, 60, 120]) {
    const r = new Run(), m = jogar(r, fps)
    const ganho = m.forward / antes.forward
    assert.ok(m.forward > 34 && m.forward < 36, `${fps} Hz: média ${m.forward}`)
    assert.ok(ganho > 1.45 && ganho < 1.53, 'ganho ' + ganho)
    // Measured as metres per second on the snow, turbo included.
    assert.ok(m.real > 34 && m.real < 36.5, 'real ' + m.real)
    // The longer course keeps the duration: about 21 s instead of 20 s.
    assert.ok(m.total > antes.curso - 1 && m.total < antes.curso + 2.5, 'duração ' + m.total)
    assert.ok(m.decolagem > 6 && m.decolagem < 8, 'até a rampa ' + m.decolagem)
    assert.equal(r.score, gems.length)
  }
})

test('a travessia mantém a duração, 120 coroas e nenhum tropeço com dois botões a 30, 60 e 120 Hz', () => {
  for (const fps of [30, 60, 120]) {
    const v = new Travessia()
    let total = 0
    do {
      const r = v.atual, m = jogar(r, fps)
      total += m.total
      assert.ok(m.forward > 34 && m.forward < 36.2, `pista ${r.chapter} a ${fps} Hz: ${m.forward}`)
      assert.ok(m.real > 34 && m.real < 39, `pista ${r.chapter}: real ${m.real}`)
      assert.equal(r.score, 40, `pista ${r.chapter} a ${fps} Hz`)
      assert.equal(r.eventos.length, desafios[r.chapter].length)
      assert.deepEqual(r.eventos.filter(e => !e.acertou), [])
    } while (v.proximo())
    assert.ok(v.fim && v.coroas === 120)
    assert.ok(Math.abs(total - antes.travessia) < 6, 'travessia ' + total)
  }
})

test('sem direção a pista continua desafiadora: botão fixo coleta menos da metade', () => {
  for (const fixo of [-1, 0, 1]) {
    const r = new Run(), m = jogar(r, 60, fixo)
    assert.ok(r.score < gems.length / 2, `entrada ${fixo}: ${r.score}`)
    // A sloppy line never outruns the crown line by much.
    assert.ok(m.real < 34, 'real ' + m.real)
  }
})

test('passagem: Vila e Gruta chegam sem frear e sem parar; Porto e o Run avulso freiam', () => {
  assert.equal(new Run().passagem, false)
  assert.deepEqual([0, 1, 2].map(c => new Trecho(c).passagem), [true, true, false])
  for (const r of [new Run(), new Trecho(0), new Trecho(1), new Trecho(2)]) {
    // Pace on the last full step: the final one is clipped at the line.
    let ultimo = 0, passo = 0, f = 0
    while (!r.done) {
      if (r.waiting) r.choose(0)
      r.input = botoes(r)
      const s = r.s
      r.tick(1 / 120)
      ultimo = passo
      passo = (r.s - s) * 120
      f = r.forward
    }
    assert.equal(r.s, finish)
    if (r.passagem) {
      // Full pace on the last step, the board centred for the next course.
      assert.ok(ultimo > f * 0.98, `pista ${r.chapter}: ${ultimo} m/s`)
      assert.ok(r.speed > 1.5, 'speed ' + r.speed)
      assert.ok(Math.abs(r.offset) < 0.3)
    } else {
      assert.ok(ultimo < f * 0.05, 'freio ' + ultimo)
      assert.equal(r.speed, 0)
    }
  }
  for (const passagem of [false, true]) {
    let s = 0
    for (let t = 0; t <= endTime; t += 0.01) {
      if (t > 14 && t < landingTime) continue
      assert.ok(distance(t, passagem) >= s - 1e-9)
      s = distance(t, passagem)
    }
    assert.equal(distance(endTime, passagem), finish)
  }
})

test('a pista seguinte herda velocidade, turbo e sequência, mas não idade nem coroas', () => {
  const v = new Travessia()
  for (const chapter of [0, 1]) {
    const r = v.atual
    jogar(r, 60)
    // Leave the turbo lit at the line so the hand-over is visible.
    r.turboTime = 0.7
    r.turbo = 0.9
    assert.ok(v.proximo())
    const n = v.atual
    assert.equal(n.chapter, chapter + 1)
    assert.deepEqual([n.forward, n.turbo, n.turboTime, n.streak], [r.forward, r.turbo, r.turboTime, r.streak])
    assert.ok(n.forward > handling.cruise && n.streak === 40 * (chapter + 1))
    assert.deepEqual([n.age, n.score, n.t, n.s, n.offset, n.eventos.length], [0, 0, 0, 0, 0, 0])
    assert.ok(n.coins.every(c => !c.got) && n.boosting)
    // The chain carries on: the next crown is number 41 or 81, not number 1.
    const antes = n.streak
    while (n.score < 1) {
      n.input = botoes(n)
      n.tick(1 / 120)
    }
    assert.equal(n.streak, antes + 1)
  }
  // A fresh run, or the first course, starts from rest.
  const novo = new Travessia().atual
  assert.deepEqual([novo.forward, novo.turbo, novo.turboTime, novo.streak], [handling.start, 0, 0, 0])
})

test('capítulos 1 e 2 abrem com 35 m sem perigos e duas coroas fáceis', () => {
  for (const chapter of [1, 2]) {
    for (const d of desafios[chapter]) assert.ok(d.s >= 35, `${d.tipo} em ${d.s} m`)
    const perigo = desafios[chapter].find(d => !bonus(d))
    assert.ok(perigo.s - perigo.raio >= 45, `${perigo.tipo} em ${perigo.s} m`)
    // With the inherited top speed and no input at all, both crowns are caught.
    for (const fps of [30, 60, 120]) {
      const r = new Trecho(chapter), clock = new PhysicsClock()
      r.forward = handling.limit
      while (r.s < gems[1].s + 2) clock.advance(1 / fps, dt => r.tick(dt))
      assert.ok(r.coins[0].got && r.coins[1].got, `pista ${chapter} a ${fps} Hz`)
    }
  }
})

test('desafios novos nos trechos estendidos, variados e sem sobrepor marcos, salto ou chegada', () => {
  const novos = new Set()
  for (const [chapter, lista] of desafios.entries()) {
    const extra = lista.filter(d => d.s > antes.finish)
    assert.ok(extra.length >= 2, `pista ${chapter}: ${extra.length} novos`)
    for (const d of extra) novos.add(d.tipo)
    // Mid-course decisions, in metres.
    const marcos = pistas[chapter].marcos.filter(m => m !== peakTime).map(t => distance(t, chapter < 2))
    const r = new Run(chapter)
    lista.forEach((d, i) => {
      if (i) assert.ok(d.s - lista[i - 1].s >= 40, `pista ${chapter}: ${lista[i - 1].s} e ${d.s}`)
      assert.ok(d.s <= finish - 50, 'longe da chegada ' + d.s)
      assert.ok(d.s < lift - rampLength - 20 || d.s > land + 25, 'longe do salto ' + d.s)
      for (const m of marcos) assert.ok(Math.abs(d.s - m) >= 28, `${d.tipo} ${d.s} perto da decisão ${m}`)
      // The crown line threads each ring and passes clear of each hazard.
      const j = r.coins.findIndex(c => c.s > d.s), a = r.coins[j - 1], b = r.coins[j]
      const x = a.x + ((b.x - a.x) * (d.s - a.s)) / (b.s - a.s)
      const folga = bonus(d) ? d.raio - Math.abs(x - d.x) : Math.abs(x - d.x) - d.raio
      assert.ok(folga > 1.2, `pista ${chapter}, ${d.tipo} em ${d.s}: folga ${folga}`)
      assert.ok(Math.abs(linha(d.s, chapter) - x) < 0.4)
    })
  }
  assert.ok(novos.size >= 5, [...novos].join())
})

test('pista de 676 m com 40 coroas preserva rampa, relógio de 0 a 30 s e decisões', () => {
  assert.deepEqual([lift, land, finish, rampLength, rampHeight], [238, 282, 676, 14, 3.2])
  assert.deepEqual(cues, { takeoff: 14, question: peakTime, landing: landingTime, end: endTime })
  assert.equal(gems.length, 40)
  assert.ok(gems.every((c, i) => !i || c.s > gems[i - 1].s) && gems.at(-1).s < finish - 10)
  assert.ok(gems.every(c => c.s < lift - rampLength || c.s > land))
  // Mid-course cues are authored in metres and land where intended.
  for (const passagem of [false, true]) for (const s of [0, 90, 200, 300, 470, 600])
    assert.ok(Math.abs(distance(instante(s, passagem), passagem) - s) < 1e-9)
  assert.deepEqual(pistas.map(p => p.marcos.length), [2, 3, 3])
  assert.ok(Math.abs(distance(pistas[0].marcos[1], true) - 472) < 1e-9)
  assert.ok(Math.abs(distance(pistas[2].marcos[2]) - 488) < 1e-9)
  assert.equal(turboRule.chain, 5)
})

test('colisão custa de 12 a 22% da velocidade sem parar a descida; desvio limpo dá impulso', () => {
  for (const fps of [30, 60, 120]) {
    const r = new Trecho(0), clock = new PhysicsClock()
    let antes = r.forward
    // Straight down the middle meets the first sawhorse.
    while (!r.eventos.length) {
      antes = r.forward
      clock.advance(1 / fps, dt => { if (!r.eventos.length) r.tick(dt) })
    }
    const perda = 1 - r.forward / antes
    assert.equal(r.eventos[0].acertou, false)
    assert.ok(perda > 0.12 && perda < 0.22, `${fps} Hz: perda ${perda}`)
    assert.ok(r.forward >= handling.cruise && r.impulse > 0.7)
  }
  const limpo = new Trecho(0)
  let antes = limpo.forward
  while (!limpo.eventos.length) {
    antes = limpo.forward
    limpo.input = botoes(limpo)
    limpo.tick(1 / 120)
  }
  assert.equal(limpo.eventos[0].acertou, true)
  assert.ok(limpo.forward - antes > 1.1 && limpo.forward <= handling.limit)
})
