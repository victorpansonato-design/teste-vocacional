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
  assert.ok(guia.inclinar(dt,0,0) > .5)
  assert.equal(tick(),0)
  assert.equal(tick(),1)
  assert.equal(guia.etapa,'coroas')
  // Past the fifth crown the lesson asks for the left turn.
  const quinta = gems[4].s + 2
  for (let i=0;i<120;i++) tick(quinta)
  guia.soltar(-.9)
  assert.ok(guia.inclinar(dt,0,0) < -.5)
  assert.equal(tick(quinta),2)
  assert.equal(guia.etapa,'livre')
  for (let i=0;i<120;i++) tick(quinta + 1)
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
  assert.equal(guia.taxa,0)
  usar(1,true)
  guia.interromper()
  usar(0,false)
  assert.equal(guia.etapa,'soltar')
  assert.equal(guia.taxa,0)
  usar(0,true)
  assert.equal(guia.etapa,'coroas')
  guia.dispensar()
  assert.equal(guia.taxa,1)
  assert.equal(guia.dica(180,false),'')
})

test('treino permite 40/40 mesmo esperando dois minutos e preserva o turbo a 30, 60 e 120 Hz, inclusive com dois botões', () => {
  function simular(hz, botoes = false) {
    const guia = new Treino(), r = new Run()
    const wall = new PhysicsClock(), clock = new PhysicsClock()
    const sinais = [], paradas = []
    let passos = 0
    for (let frame=0;frame<400*hz && !r.done;frame++) {
      wall.advance(1/hz,dt=>{
        const alvo = r.coins.find(c=>!c.got && c.s+1>r.s)
        const quer = alvo ? (alvo.x-r.offset)*1.2-r.velocity*.16 : 0
        r.input = botoes ? (quer > .35 ? 1 : quer < -.35 ? -1 : 0) : clamp(quer,-1,1)
        if (guia.esperando) {
          const acao = passos >= 120*120
          r.input = guia.etapa==='soltar' ? 1 : acao ? (guia.etapa==='direita'?1:-1) : 0
          if (passos === 240) paradas.push([r.s,r.turboTime])
          if (passos === 120*120) {
            assert.deepEqual([r.s,r.turboTime],paradas.at(-1))
            if (guia.etapa==='soltar') { guia.soltar(); r.input=0 }
          }
          passos++
        }
        r.edge = guia.inclinar(dt,r.input,r.edge)
        const som = guia.passo(dt,r.s,r.input,!!r.input)
        if (som>=0) { sinais.push(som); passos=0 }
        clock.advance(dt*guia.taxa,t=>r.tick(t))
        if (r.waiting) r.choose(0)
      })
    }
    assert.deepEqual(sinais,[0,1,2])
    assert.ok(paradas[0][0] < gems[0].s-.9)
    assert.ok(paradas[2][0] < gems[5].s-.9 && paradas[2][1]>0)
    assert.equal(r.done,true)
    assert.equal(r.score,40)
    return paradas
  }
  assert.deepEqual(simular(30),simular(60))
  assert.deepEqual(simular(60),simular(120))
  for (const hz of [30,60,120]) simular(hz,true)
})
