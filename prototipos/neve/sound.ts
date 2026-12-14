import type { Run } from './run.ts'

// All notes and snow textures are synthesized locally after the start gesture.
// Three buses: music (ducks under effects), ambience (wind, board, carving) and
// effects (coins, launch, landing). A soft compressor glues them; mute acts on
// the master gain only, so every layer follows it.
export function synth() {
  const ctx = new AudioContext()
  const out = ctx.createGain()
  const glue = ctx.createDynamicsCompressor()
  out.gain.value = 0.34
  glue.threshold.value = -16
  glue.knee.value = 12
  glue.ratio.value = 3
  glue.attack.value = 0.004
  glue.release.value = 0.2
  glue.connect(out).connect(ctx.destination)
  const music = ctx.createBiquadFilter(),
    duck = ctx.createGain(),
    bed = ctx.createGain()
  music.frequency.value = 6500
  // bed follows the slow-motion rate: the score steps back while the lesson runs.
  music.connect(duck).connect(bed).connect(glue)
  const fx = ctx.createGain()
  fx.gain.value = 0.9
  fx.connect(glue)
  // Short shimmering echo for coins and stings.
  const echo = ctx.createDelay(1),
    feedback = ctx.createGain(),
    damp = ctx.createBiquadFilter(),
    wet = ctx.createGain()
  echo.delayTime.value = 0.19
  feedback.gain.value = 0.3
  damp.type = 'lowpass'
  damp.frequency.value = 3400
  wet.gain.value = 0.26
  fx.connect(echo)
  echo.connect(damp).connect(feedback).connect(echo)
  damp.connect(wet).connect(glue)
  const amb = ctx.createGain()
  amb.connect(glue)

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function wash(freq: number, type: BiquadFilterType = 'bandpass', q = 0.78, dest: AudioNode = amb) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      volume = ctx.createGain()
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = q
    volume.gain.value = 0
    src.buffer = noise
    src.loop = true
    src.connect(filter).connect(volume).connect(dest)
    src.start(0, Math.random() * 1.5)
    return { filter, volume }
  }
  const carvePan = ctx.createStereoPanner()
  carvePan.connect(amb)
  const wind = wash(375),
    whistle = wash(980, 'bandpass', 7),
    rumble = wash(150, 'lowpass', 0.6),
    snow = wash(2050, 'bandpass', 0.78, carvePan)

  function note(
    freq: number,
    level: number,
    length: number,
    type: OscillatorType = 'sine',
    when = ctx.currentTime,
    end = freq,
    dest: AudioNode = music,
    attack = 0.009,
  ) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, when)
    osc.frequency.exponentialRampToValueAtTime(end, when + length)
    amp.gain.setValueAtTime(0.0001, when)
    amp.gain.linearRampToValueAtTime(level, when + attack)
    amp.gain.exponentialRampToValueAtTime(0.0001, when + length)
    osc.connect(amp).connect(dest)
    osc.start(when)
    osc.stop(when + length + 0.02)
  }
  // Filtered noise hit: hats, snare, crunch, whoosh and cymbals.
  function hiss(
    when: number,
    length: number,
    level: number,
    type: BiquadFilterType,
    freq: number,
    end = freq,
    q = 0.9,
    dest: AudioNode = music,
    attack = 0.003,
  ) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain()
    src.buffer = noise
    filter.type = type
    filter.Q.value = q
    filter.frequency.setValueAtTime(freq, when)
    filter.frequency.exponentialRampToValueAtTime(end, when + length)
    amp.gain.setValueAtTime(0.0001, when)
    amp.gain.linearRampToValueAtTime(level, when + attack)
    amp.gain.exponentialRampToValueAtTime(0.0001, when + length)
    src.connect(filter).connect(amp).connect(dest)
    src.start(when, Math.random() * 1.5)
    src.stop(when + length + 0.02)
  }
  function dip(depth: number, hold: number) {
    const t = ctx.currentTime
    duck.gain.cancelScheduledValues(t)
    duck.gain.setTargetAtTime(depth, t, 0.012)
    duck.gain.setTargetAtTime(1, t + hold, 0.14)
  }

  function chime(n: number) {
    const f = [659, 784, 880, 987, 1175][n % 5]
    note(f, 0.34, 0.41, 'sine', ctx.currentTime, f, fx)
    note(f * 2, 0.13, 0.23, 'sine', ctx.currentTime + 0.04, f * 2, fx)
  }
  // Plain kick for the score and the start; strong is the landing impact.
  function hit(strong = false) {
    const t = ctx.currentTime
    if (!strong) return note(164, 0.65, 0.29, 'sine', t, 39)
    dip(0.55, 0.22)
    note(150, 0.95, 0.42, 'sine', t, 34, fx, 0.004)
    note(78, 0.5, 0.3, 'triangle', t, 40, fx, 0.004)
    hiss(t, 0.28, 0.5, 'lowpass', 1500, 260, 0.7, fx, 0.002)
    hiss(t + 0.01, 1.2, 0.085, 'highpass', 6500, 5200, 0.5, fx)
    // Short major sting: "pouso perfeito".
    note(783.99, 0.12, 0.5, 'triangle', t + 0.06, 783.99, fx)
    note(1046.5, 0.13, 0.62, 'triangle', t + 0.13, 1046.5, fx)
    note(1318.5, 0.06, 0.5, 'sine', t + 0.13, 1318.5, fx)
  }
  // Takeoff: compression pop, rising whoosh and an upward sweep.
  function turbo() {
    const t = ctx.currentTime
    hiss(t, 0.72, 0.22, 'bandpass', 190, 2200, 1.2, fx, 0.06)
    note(75, 0.21, 0.54, 'triangle', t, 196, fx, 0.035)
  }
  function launch() {
    const t = ctx.currentTime
    dip(0.7, 0.3)
    note(96, 0.55, 0.17, 'sine', t, 44, fx, 0.003)
    hiss(t, 0.62, 0.3, 'bandpass', 380, 2700, 1.3, fx, 0.09)
    note(210, 0.11, 0.52, 'triangle', t + 0.02, 680, fx, 0.05)
    ;[523.25, 659.25, 783.99].forEach((f, j) => note(f, 0.055, 0.42, 'sine', t + 0.08 + j * 0.05, f, fx))
  }
  // Coins climb a C major pentatonic, in key with the A minor / F / C / G loop.
  // Two octaves of climb, then the top keeps sparkling. Every fifth coin in a
  // streak adds an arpeggio flourish.
  const penta = [0, 2, 4, 7, 9]
  let side = 1
  // Two fixed panners instead of one new node per coin.
  const panL = ctx.createStereoPanner(),
    panR = ctx.createStereoPanner()
  panL.pan.value = -0.18
  panR.pan.value = 0.18
  panL.connect(fx)
  panR.connect(fx)
  function coin(streak: number) {
    const t = ctx.currentTime
    const n = Math.max(0, Math.floor(streak) - 1)
    const degree = n < 10 ? n : 5 + ((n - 10) % 5)
    const f = 523.25 * 2 ** ((12 * Math.floor(degree / 5) + penta[degree % 5]) / 12)
    side = -side
    const pan = side > 0 ? panR : panL
    dip(0.8, 0.06)
    note(f, 0.2, 0.34, 'sine', t, f, pan, 0.003)
    note(f * 2, 0.075, 0.2, 'sine', t, f * 2, pan, 0.002)
    note(f * 3.01, 0.04, 0.09, 'sine', t, f * 3.01, pan, 0.002)
    note(f / 2, 0.06, 0.11, 'triangle', t, f / 2, pan, 0.002)
    if (streak >= 3) note(f * 1.5, 0.06, 0.26, 'sine', t + 0.055, f * 1.5, pan)
    if (streak > 0 && streak % 5 === 0) {
      ;[1.25, 1.5, 2, 2.5].forEach((m, j) =>
        note(f * m, 0.085, 0.36, 'triangle', t + 0.07 + j * 0.055, f * m, fx),
      )
      hiss(t + 0.05, 0.5, 0.05, 'highpass', 8000, 11000, 0.6, fx, 0.02)
    }
  }
  function reward(i: number) {
    ;[0, 4, 7, 12, 16].forEach((n, j) =>
      note(330 * 2 ** ((n + i) / 12), 0.26, 0.95, 'triangle', ctx.currentTime + j * 0.088, undefined, fx),
    )
    hiss(ctx.currentTime, 1.1, 0.05, 'highpass', 7000, 10000, 0.6, fx, 0.15)
  }

  // Practice cues: glass bells (sine + inharmonic partial) in C major, so they
  // sit on the loop. 0 first carve: rising third; 1 inversion: the mirror,
  // falling; 2 released and done: resolved arpeggio with a soft shimmer.
  // Skipped while muted or suspended, so nothing queues up for the resume.
  let muted = false
  function bell(f: number, level: number, when: number, length = 0.7) {
    note(f, level, length, 'sine', when, f, fx, 0.004)
    note(f * 2.76, level * 0.22, length * 0.35, 'sine', when, f * 2.76, fx, 0.002)
  }
  function learn(step: number) {
    if (muted || ctx.state !== 'running') return
    const t = ctx.currentTime
    dip(0.6, step >= 2 ? 0.55 : 0.3)
    if (step <= 0) {
      bell(659.25, 0.16, t)
      bell(783.99, 0.18, t + 0.09, 0.9)
    } else if (step === 1) {
      bell(783.99, 0.16, t)
      bell(587.33, 0.17, t + 0.09, 0.9)
    } else {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f, j) => bell(f, 0.15 + j * 0.015, t + j * 0.075, 1.1))
      note(261.63, 0.1, 1.2, 'triangle', t, 261.63, fx, 0.02)
      hiss(t + 0.2, 0.9, 0.035, 'highpass', 7500, 10500, 0.6, fx, 0.2)
    }
  }

  let beat = 0,
    slow = 1,
    lastT = 0,
    next = ctx.currentTime,
    gust = 0.5,
    gustAt = 0
  const clamp = (v: number, l = 0, h = 1) => Math.max(l, Math.min(h, v))
  function update(r: Run, rate = 1) {
    const t = ctx.currentTime
    // Ease into slow motion quickly and back out over about a second.
    // Time based, so 60 Hz and 120 Hz screens recover alike (tau 0.08 s / 0.6 s).
    const target = clamp(rate)
    const dt = clamp(t - lastT, 0, 0.1)
    lastT = t
    slow += (target - slow) * (1 - Math.exp(-dt / (target < slow ? 0.08 : 0.6)))
    if (Math.abs(target - slow) < 0.002) slow = target
    const calm = 1 - slow
    bed.gain.setTargetAtTime(0.22 + 0.78 * slow, t, 0.15)
    const surge = r.flying ? 0 : r.turbo
    const energy = clamp(r.speed, 0, 1.6)
    const air = r.flying || r.jump > 0.05 ? 1 : 0
    const combo = clamp(r.streak / 8)
    // Wind: speed sets level and colour, slow random gusts move the whistle.
    if (t >= gustAt) {
      gust = Math.random()
      gustAt = t + 0.45 + Math.random() * 1.3
    }
    // In slow motion the wind settles into a soft, darker bed instead of dropping out.
    wind.filter.frequency.setTargetAtTime(
      (260 + energy * 330 + air * 260 + gust * 120 + surge * 630) * (1 - 0.35 * calm),
      t,
      0.12,
    )
    wind.volume.gain.setTargetAtTime(
      (0.04 + energy * (0.26 + 0.1 * gust) + air * 0.1) * slow + 0.07 * (0.8 + 0.4 * gust) * calm,
      t,
      0.1,
    )
    whistle.filter.frequency.setTargetAtTime(760 + energy * 520 + gust * 420 + air * 380, t, 0.25)
    whistle.volume.gain.setTargetAtTime(
      ((0.006 + energy * 0.03) * (0.4 + gust) + air * 0.035) * (0.3 + 0.7 * slow),
      t,
      0.2,
    )
    // Board: low rumble on snow, carving hiss that follows edge, slip and braking.
    const grounded = 1 - air
    const edge = Math.abs(r.edge)
    const board = 0.35 + 0.65 * slow
    rumble.volume.gain.setTargetAtTime(grounded * energy * (0.09 + 0.08 * r.impulse) * board, t, 0.05)
    rumble.filter.frequency.setTargetAtTime(110 + energy * 70, t, 0.1)
    snow.filter.frequency.setTargetAtTime(1500 + 1700 * edge + 1300 * r.braking, t, 0.05)
    snow.volume.gain.setTargetAtTime(
      grounded *
        energy *
        (0.07 + 0.2 * Math.abs(r.steer) + 0.12 * edge + 0.28 * r.braking + 0.25 * r.slip + 0.8 * r.impulse) *
        board,
      t,
      0.04,
    )
    carvePan.pan.setTargetAtTime(clamp(r.steer, -1, 1) * 0.3, t, 0.08)
    // Score: opens with speed and combo, closes for the question and slow motion.
    music.frequency.setTargetAtTime(
      r.waiting
        ? 590
        : (2600 + 3000 * Math.min(1, energy) + 1400 * combo) * (1 - 0.82 * r.focus) * (0.3 + 0.7 * slow),
      t,
      0.11,
    )
    if (t >= next - 0.03) {
      const root = [110, 87.31, 130.81, 98][Math.floor(beat / 16) % 4]
      const now = Math.max(t, next)
      const step = beat % 16
      const drive = !r.waiting && r.focus < 0.5 && slow > 0.6
      const level = r.waiting ? 0 : 0.6 + 0.4 * Math.min(1, energy)
      if (drive && beat % 4 === 0) note(164, 0.65 * level, 0.29, 'sine', now, 39)
      if (drive && step % 8 === 4) {
        hiss(now, 0.16, 0.16 * level, 'bandpass', 1900, 1500, 0.8)
        note(196, 0.12 * level, 0.1, 'triangle', now, 110)
      }
      // Hats: eighths at speed, sixteenths once the combo builds.
      if (drive && (beat % 2 === 1 || (combo > 0.6 && step % 4 !== 0)))
        hiss(now, 0.04, (0.025 + 0.045 * Math.min(1, energy)) * (beat % 2 ? 1 : 0.6), 'highpass', 7600)
      if (beat % 2 === 0)
        note(root * (beat % 8 === 6 ? 1.5 : 1), r.waiting ? 0.045 : 0.29, 0.36, 'triangle', now)
      if (beat % 8 === 0) for (const v of [2, 3, 4.5]) note(root * v, 0.079, 1.47, 'sine', now)
      if ([0, 3, 6, 10, 12, 15].includes(step))
        note(root * [4, 6, 8, 6, 4.5][beat % 5], 0.11, 0.48, 'triangle', now)
      // Counter melody joins on a long streak.
      if (drive && combo >= 1 && [2, 7, 11, 14].includes(step))
        note(root * [8, 9, 12, 10][step % 4], 0.05, 0.3, 'sine', now)
      next = now + 0.125 * (1 + r.focus) * (1 + 0.5 * calm)
      beat++
    }
  }
  function silence() {
    for (const layer of [wind, whistle, rumble, snow]) layer.volume.gain.value = 0
  }
  return {
    update,
    reward,
    chime,
    hit,
    coin,
    learn,
    launch,
    turbo,
    mute: (m: boolean) => {
      muted = m
      out.gain.setTargetAtTime(m ? 0 : 0.34, ctx.currentTime, 0.02)
    },
    pause: () => ctx.suspend(),
    resume: () => ctx.resume(),
    end: () => {
      silence()
      reward(0)
    },
  }
}
