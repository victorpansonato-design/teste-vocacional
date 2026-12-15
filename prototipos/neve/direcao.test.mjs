import test from 'node:test'
import assert from 'node:assert/strict'
import { Direcao } from './direcao.ts'
import { passagem } from './portais.ts'
import { finish, PhysicsClock } from './run.ts'
import { Travessia } from './travessia.ts'

test('dois dedos, inversão e devolução de controle sem perder o dedo anterior', () => {
  const d = new Direcao()
  d.pressionar('11', -1)
  d.pressionar('15', 1)
  assert.equal(d.eixo, 1)
  assert.ok(d.soltar('15', false))
  assert.equal(d.eixo, -1)
  assert.equal(d.soltar('15', true), false)
  assert.equal(d.segurando, true)
  d.soltar('11', true)
  assert.equal(d.eixo, 0)
})

test('toques curtos entre quadros, cancelamento e pausa', () => {
  const d = new Direcao()
  d.pressionar('11', 1)
  d.soltar('11', false)
  assert.equal(d.segurando, false)
  d.passo(1 / 30)
  assert.equal(d.eixo, 1)
  d.passo(1 / 30)
  assert.equal(d.eixo, 0)
  d.pressionar('KeyA', -1)
  d.pressionar('13', 1)
  d.limpar()
  assert.equal(d.eixo, 0)
  assert.equal(d.soltar('KeyA', false), false)
})

test('soltar após uma curva longa devolve o eixo ao neutro no mesmo instante', () => {
  const d = new Direcao()
  d.pressionar('touch', 1)
  d.passo(.4)
  assert.equal(d.eixo, 1)
  d.soltar('touch', false)
  assert.equal(d.eixo, 0)
})

test('as 120 coroas são alcançáveis incluindo a duração mínima do toque', () => {
  for (const fps of [30, 60, 120]) {
    const viagem = new Travessia(), d = new Direcao(), clock = new PhysicsClock()
    let lado = 0
    do {
      const r = viagem.atual
      for (let frame = 0; !r.done && frame < fps * 35; frame++) {
        if (r.waiting) r.choose(2)
        const alvo = r.coins.find(c => !c.got && c.s + 1 > r.s)
        const erro = alvo ? (alvo.x - r.offset) * 1.2 - r.velocity * .16 : 0
        const novo = r.flying || Math.abs(erro) < .35 ? 0 : Math.sign(erro)
        if (novo !== lado) {
          if (lado) d.soltar(String(lado), false)
          lado = novo
          if (lado) d.pressionar(String(lado), lado)
        }
        clock.advance(1 / fps, dt => {
          d.passo(dt)
          r.input = d.eixo
          r.tick(dt)
        })
      }
      assert.equal(r.eventos.filter(e => !e.acertou).length, 0)
    } while (viagem.proximo())
    assert.equal(viagem.coroas, 120)
    assert.equal(viagem.melhor, 120)
    assert.equal(viagem.respostas.length, 8)
  }
})

test('o túnel cobre a mudança de geometria e libera a leitura da pista', () => {
  for (const chapter of [0, 1]) {
    const old = {chapter, passagem: true, s: finish}
    const next = {chapter: chapter + 1, passagem: chapter === 0, s: 0}
    assert.deepEqual(passagem(old), passagem(next))
    for (const r of [old, next]) assert.equal(passagem(r).forca, 1)
    assert.equal(passagem({...old, s: finish - 30}).forca, 0)
    assert.equal(passagem({...next, s: 17}).forca, 0)
  }
  assert.equal(passagem({chapter: 2, passagem: false, s: finish}).forca, 0)
})
