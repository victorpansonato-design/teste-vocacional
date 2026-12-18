import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clamp, PhysicsClock, Run, gems } from './run.ts'
import { Treino } from './treino.ts'

test('arrasto rápido no sentido certo registra curva e soltura, inclusive após espera', () => {
  const guia = new Treino(), dt = 1/120
  const tick = (s=0) => guia.passo(dt, s, 0, false)
  for (let i=0;i<120;i++) tick()
  guia.soltar(-1)
  assert.equal(tick(),-1)
  guia.soltar(.9)
  assert.equal(tick(),0)
  assert.equal(tick(),1)
  assert.equal(guia.etapa,'coroas')
  // Past the fifth crown the lesson asks for the left turn.
  const quinta = gems[4].s + 2
  for (let i=0;i<120;i++) tick(quinta)
  guia.soltar(-.9)
  assert.equal(tick(quinta),2)
  assert.equal(guia.etapa,'livre')
  for (let i=0;i<120;i++) tick(140)
  assert.equal(guia.taxa,1)
})

test('toque parado, ruído, sentido errado e cancelamento não contam como manobra', () => {
  const guia = new Treino()
  function usar(eixo, gesto, n = 120) {
    for (let i=0;i<n;i++) guia.passo(1/120, 0, eixo, gesto)
  }
  usar(1,false)
  usar(.3,true)
  usar(-1,true)
  usar(.8,true,8)
  guia.interromper()
  usar(1,true,8)
  assert.equal(guia.etapa,'direita')
  assert.ok(guia.taxa > 0)
  usar(1,true)
  guia.interromper()
  usar(0,false)
  assert.equal(guia.etapa,'soltar')
  assert.ok(guia.taxa > 0)
  guia.soltar()
  usar(0,false)
  assert.equal(guia.etapa,'coroas')
  guia.dispensar()
  assert.equal(guia.taxa,1)
  assert.equal(guia.dica(180,false),'')
})

test('sem gestos, a largada avança até a primeira pergunta sem inventar acertos', () => {
  const guia = new Treino(), r = new Run(), clock = new PhysicsClock()
  const etapas = new Set()
  let anterior = 0
  for (let i = 0; i < 120 * 18 && !r.waiting; i++) {
    const sinal = guia.passo(1/120, r.s, 0, false)
    assert.equal(sinal, -1)
    assert.ok(guia.taxa >= 0.48 && guia.taxa <= 1)
    etapas.add(guia.dica(r.s, r.boosting))
    clock.advance(guia.taxa/120, dt => r.tick(dt))
    if (i % 12 === 11 && r.s < 140) {
      assert.ok(r.s > anterior)
      anterior = r.s
    }
    if (r.s > 125) {
      assert.equal(guia.taxa, 1)
      assert.equal(guia.ativo, false)
    }
  }
  assert.ok(r.waiting)
  assert.ok(etapas.has('direita') && etapas.has('esquerda') && etapas.has('salto'))
  assert.ok(!etapas.has('boa'))
})

test('o treino em movimento permite 40/40 e turbo a 30, 60 e 120 Hz, inclusive com dois botões', () => {
  function simular(hz, botoes = false) {
    const guia = new Treino(), r = new Run()
    const wall = new PhysicsClock(), clock = new PhysicsClock()
    const sinais = []
    let anterior = 0, turbo = false
    for (let frame=0;frame<60*hz && !r.done;frame++) {
      wall.advance(1/hz,dt=>{
        const alvo = r.coins.find(c=>!c.got && c.s+1>r.s)
        const quer = alvo ? (alvo.x-r.offset)*1.2-r.velocity*.16 : 0
        r.input = botoes ? (quer > .35 ? 1 : quer < -.35 ? -1 : 0) : clamp(quer,-1,1)
        if (anterior && !r.input) guia.soltar(anterior)
        anterior = r.input
        const som = guia.passo(dt,r.s,r.input,!!r.input)
        if (som>=0) sinais.push(som)
        clock.advance(dt*guia.taxa,t=>r.tick(t))
        if (r.boosting) turbo = true
        if (r.waiting) r.choose(0)
      })
    }
    assert.ok(turbo)
    assert.equal(r.done,true)
    assert.equal(r.score,40)
    return sinais
  }
  for (const botoes of [false,true]) {
    assert.deepEqual(simular(30,botoes),simular(60,botoes))
    assert.deepEqual(simular(60,botoes),simular(120,botoes))
  }
})
