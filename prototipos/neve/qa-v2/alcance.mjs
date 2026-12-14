// Diagnóstico local. Compara comandos possíveis, sem alterar o estado físico por fora de Run.
import { Run, PhysicsClock, clamp } from '../run.ts'

function runLine(hz, policy) {
  const r = new Run()
  const clock = new PhysicsClock()
  const gaps = r.coins.map(() => Infinity)
  for (let frame = 0; frame < 40 * hz && !r.done; frame++) {
    if (r.waiting) r.choose(1)
    r.input = policy(r)
    clock.advance(1 / hz, dt => {
      const old = r.s
      r.tick(dt)
      for (const [i, c] of r.coins.entries()) {
        // Mesma janela longitudinal usada para coletar em Run.tick.
        if (old <= c.s + 1 && r.s >= c.s - 0.9)
          gaps[i] = Math.min(gaps[i], Math.abs(r.offset - c.x))
      }
    })
  }
  if (!r.done) throw Error('Partida incompleta')
  return {
    score: r.score,
    missed: r.coins.flatMap((c, i) => c.got ? [] : [i + 1]),
    gaps
  }
}

for (const hz of [30, 60, 120]) {
  const line = runLine(hz, r => {
    const next = r.coins.find(c => !c.got && c.s + 1 > r.s)
    return next ? clamp((next.x - r.offset) * 1.2 - r.velocity * 0.16, -1, 1) : 0
  })
  const trials = [line, runLine(hz, () => -1), runLine(hz, () => 1)]
  // Varia o ponto de inversão antes do salto e na reta final.
  for (const start of [175, 395]) {
    for (let s = start; s <= start + 50; s += 2)
      trials.push(runLine(hz, r => r.s < s ? -1 : 1))
  }
  console.log(hz, 'Hz · perseguição', line.score, '· perdidas', line.missed)
  for (const i of line.missed) {
    const gap = Math.min(...trials.map(t => t.gaps[i - 1]))
    console.log('Coroa', i, '· menor distância lateral nas', trials.length, 'linhas', gap.toFixed(3), 'm')
  }
}
