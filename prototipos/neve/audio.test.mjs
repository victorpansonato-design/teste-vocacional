import test from 'node:test'
import assert from 'node:assert/strict'

// Fake Web Audio graph: counts nodes and records the last target per param.
function fakeAudio() {
  const log = { nodes: {}, ctx: null, gains: [] }
  const param = (v = 0) => ({
    value: v,
    last: v,
    setValueAtTime(x) {
      this.last = x
    },
    linearRampToValueAtTime(x) {
      this.last = x
    },
    exponentialRampToValueAtTime(x) {
      this.last = x
    },
    setTargetAtTime(x) {
      this.last = x
    },
    cancelScheduledValues() {},
  })
  const node = (kind, extra = {}) => {
    log.nodes[kind] = (log.nodes[kind] ?? 0) + 1
    return { connect: (d) => d, start() {}, stop() {}, ...extra }
  }
  class Ctx {
    constructor() {
      this.currentTime = 0
      this.sampleRate = 8000
      this.state = 'running'
      this.destination = {}
      log.ctx = this
    }
    createGain() {
      const g = node('gain', { gain: param(1) })
      log.gains.push(g)
      return g
    }
    createBiquadFilter() {
      return node('filter', {
        frequency: param(350),
        Q: param(1),
        type: 'lowpass',
      })
    }
    createDynamicsCompressor() {
      return node('comp', {
        threshold: param(),
        knee: param(),
        ratio: param(),
        attack: param(),
        release: param(),
      })
    }
    createDelay() {
      return node('delay', { delayTime: param() })
    }
    createStereoPanner() {
      return node('pan', { pan: param() })
    }
    createOscillator() {
      return node('osc', { frequency: param(440), type: 'sine' })
    }
    createBufferSource() {
      return node('src', { buffer: null, loop: false })
    }
    createBuffer(c, n) {
      const d = new Float32Array(n)
      return { getChannelData: () => d }
    }
    suspend() {
      this.state = 'suspended'
    }
    resume() {
      this.state = 'running'
    }
  }
  globalThis.AudioContext = Ctx
  return log
}

const run = {
  flying: false,
  turbo: 0,
  speed: 1,
  jump: 0,
  streak: 0,
  edge: 0.3,
  impulse: 0,
  braking: 0,
  slip: 0,
  steer: 0.2,
  waiting: false,
  focus: 0,
}
const log = fakeAudio()
const { synth } = await import('./sound.ts')
const s = synth()

test('learn plays a short cue and respects mute and pause', () => {
  for (const k of [0, 1, 2]) {
    const before = log.nodes.osc ?? 0
    s.learn(k)
    assert.ok(log.nodes.osc - before >= 4, `step ${k} schedules notes`)
  }
  s.mute(true)
  let before = log.nodes.osc
  s.learn(2)
  assert.equal(log.nodes.osc, before, 'muted: silent')
  s.mute(false)
  s.pause()
  s.learn(0)
  assert.equal(log.nodes.osc, before, 'paused: nothing queued')
  s.resume()
})

test('coins reuse panners', () => {
  const pans = log.nodes.pan
  for (let i = 1; i <= 12; i++) s.coin(i)
  assert.equal(log.nodes.pan, pans)
})

test('slow motion lowers music, keeps soft wind, recovers gradually', () => {
  log.gains.length = 0
  const p = synth()
  // Creation order: out, duck, bed, fx, feedback, wet, amb, wind, whistle, rumble, snow.
  const bed = log.gains[2].gain,
    wind = log.gains[7].gain,
    snow = log.gains[10].gain
  const tick = (rate, secs) => {
    for (let i = 0; i < secs * 60; i++) {
      log.ctx.currentTime += 1 / 60
      p.update(run, rate)
    }
  }
  tick(1, 1)
  const full = { bed: bed.last, wind: wind.last, snow: snow.last }
  tick(0, 0.5)
  const low = { bed: bed.last, wind: wind.last, snow: snow.last }
  assert.ok(low.bed < 0.3 && full.bed > 0.95, `music ${full.bed} -> ${low.bed}`)
  assert.ok(low.wind > 0.04 && low.wind < full.wind, `wind stays soft ${full.wind} -> ${low.wind}`)
  assert.ok(low.snow < full.snow, 'board quieter')
  tick(1, 0.25)
  assert.ok(bed.last > low.bed && bed.last < 0.9, `gradual return ${bed.last}`)
  tick(1, 3)
  assert.ok(bed.last > 0.99, 'back to full')
  console.log({ full, low })
})
