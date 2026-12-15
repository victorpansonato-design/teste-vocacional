import test from 'node:test'
import assert from 'node:assert/strict'

// Fake Web Audio graph: counts nodes and records the last target per param.
function fakeAudio() {
  const log = { nodes: {}, ctx: null, gains: [], filters: [], freqs: [] }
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
      const f = node('filter', {
        frequency: param(350),
        Q: param(1),
        type: 'lowpass',
      })
      log.filters.push(f)
      return f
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
      const frequency = param(440)
      const set = frequency.setValueAtTime
      frequency.setValueAtTime = function (x, w) {
        log.freqs.push(Math.round(x))
        set.call(this, x, w)
      }
      return node('osc', { frequency, type: 'sine' })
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

// Chapters, obstacles, passages and celebration.
const { chapterOf } = await import('./sound.ts')
const voices = () => (log.nodes.osc ?? 0) + (log.nodes.src ?? 0)
function rig() {
  log.gains.length = 0
  log.filters.length = 0
  const p = synth()
  // First gain is the master, first filter the score's lowpass.
  return { p, ctx: log.ctx, out: log.gains[0].gain, music: log.filters[0].frequency }
}
function play(p, ctx, r, secs, rate = 1) {
  const v = voices()
  log.freqs.length = 0
  for (let i = 0; i < secs * 60; i++) {
    ctx.currentTime += 1 / 60
    p.update(r, rate)
  }
  return { perSec: (voices() - v) / secs, freqs: new Set(log.freqs) }
}
const at = (chapter, extra = {}) => ({ ...run, chapter, ...extra })

test('chapter index: missing is the village, out of range clamps', () => {
  assert.equal(chapterOf({}), 0)
  assert.equal(chapterOf({ chapter: NaN }), 0)
  assert.equal(chapterOf({ chapter: -2 }), 0)
  assert.equal(chapterOf({ chapter: 1.7 }), 1)
  assert.equal(chapterOf({ chapter: 9 }), 2)
})

test('each chapter has its own score within a voice budget', () => {
  const scores = [0, 1, 2].map((ch) => {
    const { p, ctx } = rig()
    return play(p, ctx, at(ch), 20)
  })
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    const a = scores[i].freqs,
      b = scores[j].freqs
    const shared = [...a].filter((f) => b.has(f)).length
    const jaccard = shared / new Set([...a, ...b]).size
    assert.ok(jaccard < 0.3, `chapters ${i}/${j} overlap ${jaccard.toFixed(2)}`)
  }
  for (const s of scores) assert.ok(s.perSec > 8 && s.perSec < 60, `voices/s ${s.perSec}`)
  console.log('voices/s', scores.map((s) => s.perSec.toFixed(1)))
})

test('restart goes back to the village score', () => {
  const { p, ctx } = rig()
  play(p, ctx, at(2), 3)
  const back = play(p, ctx, at(0), 3)
  assert.ok(back.freqs.has(164) && !back.freqs.has(150), 'village kick, no harbour kick')
})

test('passage plays the chapter sting once, even after update saw it', () => {
  const { p, ctx } = rig()
  play(p, ctx, at(0), 1)
  play(p, ctx, at(1), 0.1)
  let v = voices()
  p.passage(1)
  assert.ok(voices() - v >= 12, 'cave sting')
  v = voices()
  p.passage(1)
  assert.equal(voices(), v, 'repeat guarded')
  ctx.currentTime += 3
  p.passage(1)
  assert.ok(voices() > v, 'plays again on a later entry')
  for (const ch of [0, 2]) {
    v = voices()
    p.passage(ch)
    assert.ok(voices() - v >= 4, `sting ${ch}`)
  }
  p.mute(true)
  v = voices()
  p.passage(1)
  assert.equal(voices(), v, 'muted: silent')
  p.mute(false)
  p.pause()
  p.passage(0)
  assert.equal(voices(), v, 'paused: silent')
  p.resume()
})

test('obstacle: dodges climb, a bump muffles the score briefly, repeats guarded', () => {
  const { p, ctx, music } = rig()
  play(p, ctx, at(2), 1)
  const pitches = []
  for (let i = 0; i < 5; i++) {
    log.freqs.length = 0
    p.obstacle(false)
    pitches.push(log.freqs[0])
    ctx.currentTime += 0.3
  }
  assert.deepEqual(pitches, [...pitches].sort((a, b) => a - b), `dodges climb ${pitches}`)
  assert.equal(new Set(pitches).size, 5)
  p.obstacle(false)
  let v = voices()
  p.obstacle(false)
  assert.equal(voices(), v, 'same instant guarded')
  const cut = music.last
  ctx.currentTime += 0.2
  v = voices()
  p.obstacle(true)
  assert.ok(voices() - v >= 5, 'bump sound')
  play(p, ctx, at(2), 1 / 60)
  assert.ok(music.last < cut * 0.6, `muffled ${cut} -> ${music.last}`)
  play(p, ctx, at(2), 1.5)
  assert.ok(music.last > cut * 0.9, `recovers ${music.last}`)
  p.mute(true)
  v = voices()
  ctx.currentTime += 1
  p.obstacle(true)
  p.obstacle(false)
  assert.equal(voices(), v, 'muted: silent')
  p.mute(false)
})

test('celebrate: one fanfare, then a busier festive finale in the harbour', () => {
  const { p, ctx } = rig()
  const night = play(p, ctx, at(2), 8)
  let v = voices()
  p.celebrate()
  assert.ok(voices() - v >= 20, 'fanfare')
  v = voices()
  p.celebrate()
  assert.equal(voices(), v, 'repeat guarded')
  const party = play(p, ctx, at(2), 8)
  assert.ok(party.perSec > night.perSec * 1.3, `night ${night.perSec} -> fest ${party.perSec}`)
  // A new chapter entry clears the finale.
  play(p, ctx, at(0), 0.5)
  const again = play(p, ctx, at(2), 8)
  assert.ok(again.perSec < party.perSec, 'festive groove reset')
})

test('muted builds no voices but keeps time; no burst after a stall', () => {
  const { p, ctx } = rig()
  p.mute(true)
  assert.equal(play(p, ctx, at(1), 4).perSec, 0, 'muted cave: nothing built')
  p.mute(false)
  ctx.currentTime += 5
  const v = voices()
  p.update(at(1))
  assert.ok(voices() - v <= 12, `one step only, got ${voices() - v}`)
})

test('long run keeps a steady voice rate', () => {
  const { p, ctx } = rig()
  const first = play(p, ctx, at(1), 10).perSec
  play(p, ctx, at(1), 100)
  const last = play(p, ctx, at(1), 10).perSec
  assert.ok(Math.abs(last - first) / first < 0.25, `${first} -> ${last}`)
})

test('portal e saltos respeitam pausa e mudo', () => {
  const { p } = rig()
  const antes = voices()
  p.mute(true)
  p.portal(1)
  p.launch(1)
  p.mute(false)
  p.pause()
  p.portal(2)
  p.launch(2)
  assert.equal(voices(), antes)
  p.resume()
  p.portal(1)
  assert.ok(voices() > antes)
})

test('volume scales the master and mute still wins', () => {
  const { p, out } = rig()
  p.volume(0.5)
  assert.equal(out.last, 0.17)
  p.mute(true)
  p.volume(1)
  assert.equal(out.last, 0)
  p.mute(false)
  assert.equal(out.last, 0.34)
  p.volume(7)
  assert.equal(out.last, 0.34, 'clamped')
})
