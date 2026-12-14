import type { Run } from './run.ts'

// All notes and snow textures are synthesized locally after the start gesture.
export function synth() {
  const ctx = new AudioContext(),
    out = ctx.createGain(),
    music = ctx.createBiquadFilter()
  out.gain.value = 0.34
  out.connect(ctx.destination)
  music.frequency.value = 6500
  music.connect(out)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function wash(freq: number) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      volume = ctx.createGain()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = 0.78
    volume.gain.value = 0
    src.buffer = noise
    src.loop = true
    src.connect(filter).connect(volume).connect(out)
    src.start()
    return { filter, volume }
  }
  const wind = wash(375),
    snow = wash(2050)
  function note(
    freq: number,
    level: number,
    length: number,
    type: OscillatorType = 'sine',
    when = ctx.currentTime,
    end = freq,
  ) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, when)
    osc.frequency.exponentialRampToValueAtTime(end, when + length)
    amp.gain.setValueAtTime(0.0001, when)
    amp.gain.linearRampToValueAtTime(level, when + 0.009)
    amp.gain.exponentialRampToValueAtTime(0.0001, when + length)
    osc.connect(amp).connect(music)
    osc.start(when)
    osc.stop(when + length + 0.01)
  }
  function chime(n: number) {
    const f = [659, 784, 880, 987, 1175][n % 5]
    note(f, 0.34, 0.41)
    note(f * 2, 0.13, 0.23, 'sine', ctx.currentTime + 0.04)
  }
  const hit = (strong = false) =>
    note(strong ? 220 : 164, strong ? 0.92 : 0.65, 0.29, 'sine', ctx.currentTime, 39)
  function reward(i: number) {
    ;[0, 4, 7, 12, 16].forEach((n, j) =>
      note(330 * 2 ** ((n + i) / 12), 0.26, 0.95, 'triangle', ctx.currentTime + j * 0.088),
    )
  }
  let beat = 0,
    next = ctx.currentTime
  function update(r: Run) {
    const t = ctx.currentTime
    const energy = r.speed
    music.frequency.setTargetAtTime(r.waiting ? 590 : 6800 - 5700 * r.focus, t, 0.11)
    wind.filter.frequency.setTargetAtTime(270 + energy * 320, t, 0.09)
    wind.volume.gain.setTargetAtTime(0.043 + energy * 0.32, t, 0.08)
    snow.volume.gain.setTargetAtTime(
      r.flying || r.jump > 0.05 ? 0 : energy * (0.083 + 0.22 * Math.abs(r.steer) + 0.8 * r.impulse),
      t,
      0.04,
    )
    if (t >= next - 0.03) {
      const root = [110, 87.31, 130.81, 98][Math.floor(beat / 16) % 4]
      const now = Math.max(t, next)
      if (beat % 4 === 0 && !r.waiting) hit()
      if (beat % 4 === 2 && !r.waiting) note(182, 0.14, 0.11, 'triangle', now, 90)
      if (beat % 2 === 0)
        note(root * (beat % 8 === 6 ? 1.5 : 1), r.waiting ? 0.045 : 0.29, 0.36, 'triangle', now)
      if (beat % 8 === 0) for (const v of [2, 3, 4.5]) note(root * v, 0.079, 1.47, 'sine', now)
      if ([0, 3, 6, 10, 12, 15].includes(beat % 16))
        note(root * [4, 6, 8, 6, 4.5][beat % 5], 0.11, 0.48, 'triangle', now)
      next = now + 0.125 * (1 + r.focus)
      beat++
    }
  }
  return {
    update,
    reward,
    chime,
    hit,
    mute: (m: boolean) => out.gain.setTargetAtTime(m ? 0 : 0.34, ctx.currentTime, 0.02),
    pause: () => ctx.suspend(),
    resume: () => ctx.resume(),
    end: () => {
      wind.volume.gain.value = 0
      snow.volume.gain.value = 0
      reward(0)
    },
  }
}
