import type { Run } from './run.ts'

// Run gains `chapter` (0 vila, 1 gruta de cristal, 2 Porto das Estrelas);
// until then a missing value counts as the village.
type Track = Run & { chapter?: number }

// Each chapter has its own score, tempo and air. Every key holds the coin
// pentatonic (C D E G A), so coins and practice bells always sit on top.
//   0 vila: A minor / F / C / G at 120 BPM, the original loop.
//   1 gruta: E minor at 100 BPM, glass bells, swelling drone, singing wind
//     tuned to the chord and a short metallic resonance (two comb loops).
//   2 porto: C lydian at 124 BPM, celesta arpeggios over a chorused pad and
//     a starry twinkle; celebrate() turns it into the festive finale.
const scenes = [
  { step: 0.125, windHz: 1, windLv: 1, whistleQ: 7, sing: false, snowHz: 1, cut: 1, hall: 0, echoFb: 0.3, echoWet: 0.26, damp: 3400 },
  { step: 0.15, windHz: 0.62, windLv: 0.6, whistleQ: 16, sing: true, snowHz: 1.3, cut: 0.8, hall: 0.5, echoFb: 0.42, echoWet: 0.32, damp: 2600 },
  { step: 0.121, windHz: 1.15, windLv: 0.72, whistleQ: 4, sing: false, snowHz: 1.1, cut: 1, hall: 0.26, echoFb: 0.36, echoWet: 0.3, damp: 4400 },
]
// Gruta: Em9, Cmaj7, Am9, Bsus4. Root (bass) and five chord tones (octave 4).
const cave = [
  { root: 82.41, tones: [329.63, 392, 493.88, 587.33, 739.99] },
  { root: 65.41, tones: [261.63, 329.63, 392, 493.88, 659.25] },
  { root: 110, tones: [220, 261.63, 329.63, 392, 493.88] },
  { root: 123.47, tones: [246.94, 329.63, 369.99, 440, 493.88] },
]
// Porto: Cmaj9, D/C (the lydian colour), Am9, Fmaj7#11.
const port = [
  { root: 130.81, tones: [261.63, 329.63, 392, 493.88, 587.33] },
  { root: 146.83, tones: [293.66, 369.99, 440, 587.33, 659.25] },
  { root: 110, tones: [220, 261.63, 329.63, 392, 493.88] },
  { root: 87.31, tones: [349.23, 440, 523.25, 659.25, 987.77] },
]
// Short motif for dodges and bumps, one pentatonic per chapter.
const keys = [
  [440, 523.25, 587.33, 659.25, 783.99],
  [659.25, 783.99, 880, 987.77, 1174.66],
  [523.25, 587.33, 659.25, 783.99, 880],
]
export const chapterOf = (r: { chapter?: number }) =>
  Math.max(0, Math.min(scenes.length - 1, Math.floor(Number(r.chapter) || 0)))

// All notes and snow textures are synthesized locally after the start gesture.
// Three buses: music (ducks under effects), ambience (wind, board, carving) and
// effects (coins, launch, landing). A soft compressor glues them; mute acts on
// the master gain only, so every layer follows it.
export function synth() {
  const ctx = new AudioContext()
  const out = ctx.createGain()
  const glue = ctx.createDynamicsCompressor()
  let base = 0.34
  out.gain.value = base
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

  // Resonance for the cave (and a little for the observatory dome): two short
  // lowpassed comb loops fed by the score and the effects. Eight fixed nodes;
  // its send stays at zero in the village.
  const hall = ctx.createGain(),
    hallIn = ctx.createBiquadFilter(),
    hallOut = ctx.createGain()
  hall.gain.value = 0
  hallIn.type = 'highpass'
  hallIn.frequency.value = 320
  hallOut.gain.value = 0.42
  bed.connect(hall)
  fx.connect(hall)
  hall.connect(hallIn)
  const combs = [
    [0.0531, 0.62],
    [0.0787, 0.58],
  ].map(([time, amount]) => {
    const d = ctx.createDelay(0.25),
      lp = ctx.createBiquadFilter(),
      fb = ctx.createGain()
    d.delayTime.value = time
    lp.type = 'lowpass'
    lp.frequency.value = 2600
    fb.gain.value = amount
    hallIn.connect(d)
    d.connect(lp).connect(fb).connect(d)
    lp.connect(hallOut)
    return fb
  })
  hallOut.connect(glue)
  // Warm brass for the finale fanfare and stereo seats for the score.
  const brass = ctx.createBiquadFilter()
  brass.type = 'lowpass'
  brass.frequency.value = 2300
  brass.Q.value = 0.7
  brass.connect(fx)
  const musL = ctx.createStereoPanner(),
    musR = ctx.createStereoPanner()
  musL.pan.value = -0.35
  musR.pan.value = 0.35
  musL.connect(music)
  musR.connect(music)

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
  // The arch starts the swell, then the chapter's own sting resolves it.
  function portal(destino: number) {
    if (!live()) return
    const t = ctx.currentTime
    const root = destino === 1 ? 164.81 : 196
    const left = destino === 1 ? panL : panR
    const right = destino === 1 ? panR : panL
    dip(.65, .74)
    hiss(t, .82, .18, 'bandpass', 260, 3240, .87, fx, .26)
    note(root / 2, .17, .74, 'triangle', t, root * 2, fx, .25)
    for (const [i, ratio] of [1, 1.5, 2, 3, 4].entries()) {
      note(root * ratio, .06, .38, 'sine', t + .12 * i, root * ratio, i % 2 ? left : right, .045)
    }
  }
  function launch(chapter = 0) {
    if (!live()) return
    const t = ctx.currentTime
    dip(0.7, 0.3)
    note(96, 0.55, 0.17, 'sine', t, 44, fx, 0.003)
    hiss(t, 0.62, 0.3, 'bandpass', 380, 2700, 1.3, fx, 0.09)
    note(210, 0.11, 0.52, 'triangle', t + 0.02, 680, fx, 0.05)
    const chord = [[523.25, 659.25, 783.99], [659.25, 783.99, 987.77], [523.25, 739.99, 1046.5]]
    chord[chapter].forEach((f, j) => note(f, 0.055, 0.42, 'sine', t + 0.08 + j * 0.05, f, fx))
  }
  // Coins climb a C major pentatonic, in key with every chapter's score.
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
  const live = () => !muted && ctx.state === 'running'
  // glass adds the high inharmonic partial of the cave crystals.
  function bell(f: number, level: number, when: number, length = 0.7, dest: AudioNode = fx, glass = false) {
    note(f, level, length, 'sine', when, f, dest, 0.004)
    note(f * 2.76, level * 0.22, length * 0.35, 'sine', when, f * 2.76, dest, 0.002)
    if (glass) note(f * 5.4, level * 0.08, length * 0.18, 'sine', when, f * 5.4, dest, 0.001)
  }
  function learn(step: number) {
    if (!live()) return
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

  // One step of the score. drive is the groove (off for the question and in
  // slow motion), level follows speed, combo opens the counter melody.
  type Pulse = {
    now: number
    beat: number
    step: number
    bar: number
    drive: boolean
    level: number
    waiting: boolean
    energy: number
    combo: number
  }
  function village({ now, beat, step, drive, level, waiting, energy, combo }: Pulse) {
    const root = [110, 87.31, 130.81, 98][Math.floor(beat / 16) % 4]
    if (drive && beat % 4 === 0) note(164, 0.65 * level, 0.29, 'sine', now, 39)
    if (drive && step % 8 === 4) {
      hiss(now, 0.16, 0.16 * level, 'bandpass', 1900, 1500, 0.8)
      note(196, 0.12 * level, 0.1, 'triangle', now, 110)
    }
    // Hats: eighths at speed, sixteenths once the combo builds.
    if (drive && (beat % 2 === 1 || (combo > 0.6 && step % 4 !== 0)))
      hiss(now, 0.04, (0.025 + 0.045 * Math.min(1, energy)) * (beat % 2 ? 1 : 0.6), 'highpass', 7600)
    if (beat % 2 === 0) note(root * (beat % 8 === 6 ? 1.5 : 1), waiting ? 0.045 : 0.29, 0.36, 'triangle', now)
    if (beat % 8 === 0) for (const v of [2, 3, 4.5]) note(root * v, 0.079, 1.47, 'sine', now)
    if ([0, 3, 6, 10, 12, 15].includes(step)) note(root * [4, 6, 8, 6, 4.5][beat % 5], 0.11, 0.48, 'triangle', now)
    // Counter melody joins on a long streak.
    if (drive && combo >= 1 && [2, 7, 11, 14].includes(step))
      note(root * [8, 9, 12, 10][step % 4], 0.05, 0.3, 'sine', now)
  }
  // Arpeggio shapes: [steps, chord-tone index]. The second shape answers the
  // first every four bars, so a phrase repeats only after eight bars.
  const caveArp = [
    [
      [0, 2, 5, 7, 10, 12, 14],
      [0, 2, 4, 1, 3, 2, 4],
    ],
    [
      [0, 3, 6, 9, 12],
      [4, 3, 2, 1, 0],
    ],
  ]
  function grotto({ now, step, bar, drive, level, waiting, energy, combo }: Pulse) {
    const { root, tones } = cave[bar % 4]
    if (step === 0) {
      // Swelling drone; the detuned sixth harmonic gives the crystal beat.
      for (const v of [2, 3, 4]) note(root * v, waiting ? 0.03 : 0.05, 2.9, 'sine', now, root * v, music, 0.6)
      note(root * 6.02, 0.02, 2.4, 'triangle', now, root * 6.02, music, 0.8)
    }
    if (step === 0 || step === 10) note(root, waiting ? 0.05 : 0.27, step ? 0.6 : 1, 'triangle', now, root, music, 0.02)
    if (drive && (step === 0 || step === 10)) note(120, 0.5 * level, 0.36, 'sine', now, 42)
    if (drive && step === 8) {
      // Glass rim instead of a snare.
      hiss(now, 0.07, 0.07 * level, 'bandpass', 3300, 2800, 6)
      note(1760, 0.025 * level, 0.12, 'sine', now)
    }
    if (drive && step % 2 === 1) hiss(now, 0.03, 0.012 + 0.025 * Math.min(1, energy), 'highpass', 9000)
    const [steps, order] = caveArp[Math.floor(bar / 4) % 2]
    const k = steps.indexOf(step)
    if (k >= 0) bell(tones[order[k]] * 2, waiting ? 0.03 : 0.085, now, 1.4, step % 4 ? musR : musL, true)
    // A drop falling into the pool, every other bar.
    if (step === 13 && bar % 2 === 1) note(tones[4] * 4, 0.03, 0.09, 'sine', now, tones[4] * 3.2, music, 0.002)
    if (drive && combo >= 1 && [4, 9, 15].includes(step)) bell(tones[step % 5] * 4, 0.035, now, 0.8, music, true)
  }
  // Up and down through two octaves of the chord.
  const portArp = [0, 1, 2, 3, 4, 3, 2, 1]
  const hook = [
    [
      [0, 783.99],
      [3, 880],
      [6, 987.77],
      [10, 1046.5],
    ],
    [
      [0, 1174.66],
      [4, 1046.5],
      [8, 987.77],
      [12, 783.99],
    ],
  ]
  function harbour({ now, beat, step, bar, drive, level, waiting, energy, combo }: Pulse) {
    const { root, tones } = port[bar % 4]
    if (step === 0)
      for (const i of [0, 2, 3])
        for (const d of [0.997, 1.003]) note(tones[i] * d, waiting ? 0.02 : 0.035, 2.2, 'triangle', now, tones[i] * d, music, 0.35)
    if ([0, 6, 8, 14].includes(step))
      note(root * (step === 14 ? 2 : 1), waiting ? 0.04 : 0.2, 0.3, 'triangle', now, root * (step === 14 ? 2 : 1))
    const groove = drive && (fest || energy > 0.7)
    if (drive && (step % 8 === 0 || (groove && step % 4 === 0))) note(150, 0.55 * level, 0.3, 'sine', now, 40)
    // Celesta: eighths, sixteenths in the finale.
    if (beat % 2 === 0 || (fest && drive)) {
      const i = portArp[(fest ? step : step / 2) % 8]
      const f = tones[i] * (i > 2 ? 2 : 4)
      const pan = beat % 2 ? musR : musL
      note(f, waiting ? 0.025 : 0.06, 0.32, 'sine', now, f, pan, 0.004)
      note(f * 4, 0.008, 0.08, 'sine', now, f * 4, pan, 0.002)
    }
    if (drive) hiss(now, 0.035, (0.01 + 0.02 * Math.min(1, energy)) * (step % 2 ? 1 : 0.5), 'highpass', 8200)
    if (!fest || !drive) {
      if (drive && combo >= 1 && [2, 7, 11, 14].includes(step)) note(tones[step % 5] * 4, 0.04, 0.3, 'sine', now)
      return
    }
    // Finale: claps, an open hat, a cymbal every four bars and the hook.
    if (step === 4 || step === 12)
      for (const o of [0, 0.011, 0.023]) hiss(now + o, 0.09, 0.11 * level, 'bandpass', 1500, 1200, 1.4)
    if (step % 4 === 2) hiss(now, 0.14, 0.03, 'highpass', 6800)
    if (step === 0 && bar % 4 === 0) hiss(now, 1.4, 0.05, 'highpass', 6000, 4800, 0.5)
    for (const [s, f] of hook[bar % 2]) if (s === step) note(f, 0.06, 0.3, 'triangle', now, f, music, 0.01)
  }
  const scores = [village, grotto, harbour]

  // Chapter entry stings.
  const stings = [
    (t: number) => {
      note(110, 0.55, 0.5, 'sine', t, 45, fx, 0.004)
      hiss(t, 0.5, 0.14, 'bandpass', 400, 2400, 1.1, fx, 0.05)
      ;[440, 523.25, 659.25, 880].forEach((f, j) => note(f, 0.13, 0.6, 'triangle', t + 0.05 + j * 0.06, f, fx))
    },
    (t: number) => {
      // A reversed swell opens into a crystal glissando over a low drone.
      hiss(t, 0.7, 0.18, 'lowpass', 300, 4200, 0.8, fx, 0.5)
      note(82.41, 0.3, 2.6, 'triangle', t + 0.4, 82.41, fx, 0.3)
      ;[659.25, 987.77, 1318.5, 1567.98, 1975.53].forEach((f, j) =>
        bell(f, 0.17 - j * 0.015, t + 0.45 + j * 0.07, 1.6, fx, true),
      )
    },
    (t: number) => {
      // Dome gong and a rising lydian celesta into a starry shimmer.
      note(130.81, 0.3, 2.4, 'sine', t, 128, fx, 0.005)
      note(130.81 * 2.4, 0.05, 1.4, 'sine', t, 130.81 * 2.4, fx, 0.005)
      ;[523.25, 659.25, 739.99, 783.99, 987.77, 1046.5, 1318.5].forEach((f, j) =>
        bell(f, 0.13, t + 0.08 + j * 0.05, 0.9),
      )
      hiss(t + 0.2, 1.4, 0.04, 'highpass', 7000, 10500, 0.6, fx, 0.4)
    },
  ]

  let beat = 0,
    slow = 1,
    lastT = 0,
    next = ctx.currentTime,
    gust = 0.5,
    gustAt = 0,
    theme = 0,
    fest = false,
    stung = -1,
    stungAt = -Infinity,
    partyAt = -Infinity,
    bumpAt = -Infinity,
    dodges = 0,
    muffle = 1,
    sparkAt = Infinity
  const clamp = (v: number, l = 0, h = 1) => Math.max(l, Math.min(h, v))
  // Switches the score at once and from bar one; the air glides over half a second.
  function enter(chapter: number) {
    const ch = chapterOf({ chapter })
    if (ch === theme) return false
    const t = ctx.currentTime,
      sc = scenes[ch]
    theme = ch
    beat = 0
    fest = false
    whistle.filter.Q.setTargetAtTime(sc.whistleQ, t, 0.4)
    hall.gain.setTargetAtTime(sc.hall, t, 0.5)
    combs[0].gain.setTargetAtTime(ch === 1 ? 0.7 : 0.6, t, 0.5)
    combs[1].gain.setTargetAtTime(ch === 1 ? 0.66 : 0.55, t, 0.5)
    feedback.gain.setTargetAtTime(sc.echoFb, t, 0.5)
    wet.gain.setTargetAtTime(sc.echoWet, t, 0.5)
    damp.frequency.setTargetAtTime(sc.damp, t, 0.5)
    next = Math.max(next, t + 0.06)
    sparkAt = ch ? t + 1.2 : Infinity
    dip(0.5, 0.35)
    return true
  }
  // Ambient one-shots: drops in the cave, twinkling stars over the harbour.
  function spark(t: number) {
    if (theme === 1) {
      const f = 1700 + Math.random() * 1500
      note(f, 0.022, 0.1, 'sine', t, f * 0.72, hall, 0.002)
      note(f, 0.012, 0.08, 'sine', t, f * 0.75, Math.random() < 0.5 ? panL : panR, 0.002)
    } else {
      const f = keys[2][Math.floor(Math.random() * 5)] * 4
      note(f, 0.014, 0.35, 'sine', t, f, Math.random() < 0.5 ? panL : panR, 0.01)
    }
  }
  function update(r: Track, rate = 1) {
    const t = ctx.currentTime
    enter(chapterOf(r))
    const sc = scenes[theme]
    // Ease into slow motion quickly and back out over about a second.
    // Time based, so 60 Hz and 120 Hz screens recover alike (tau 0.08 s / 0.6 s).
    const target = clamp(rate)
    const dt = clamp(t - lastT, 0, 0.1)
    lastT = t
    slow += (target - slow) * (1 - Math.exp(-dt / (target < slow ? 0.08 : 0.6)))
    if (Math.abs(target - slow) < 0.002) slow = target
    muffle += (1 - muffle) * (1 - Math.exp(-dt / 0.3))
    const calm = 1 - slow
    bed.gain.setTargetAtTime(0.22 + 0.78 * slow, t, 0.15)
    const surge = r.flying ? 0 : r.turbo
    const energy = clamp(r.speed * .71, 0, 1.6)
    const air = r.flying || r.jump > 0.05 ? 1 : 0
    const combo = clamp(r.streak / 8)
    // Wind: speed sets level and colour, slow random gusts move the whistle.
    if (t >= gustAt) {
      gust = Math.random()
      gustAt = t + 0.45 + Math.random() * 1.3
    }
    // In slow motion the wind settles into a soft, darker bed instead of dropping out.
    wind.filter.frequency.setTargetAtTime(
      (260 + energy * 330 + air * 260 + gust * 120 + surge * 630) * (1 - 0.35 * calm) * sc.windHz,
      t,
      0.12,
    )
    wind.volume.gain.setTargetAtTime(
      ((0.04 + energy * (0.26 + 0.1 * gust) + air * 0.1) * slow + 0.07 * (0.8 + 0.4 * gust) * calm) * sc.windLv,
      t,
      0.1,
    )
    // In the cave the whistle sings the chord's fifth instead of following the gusts.
    const bar = Math.floor(beat / 16)
    whistle.filter.frequency.setTargetAtTime(
      sc.sing ? cave[bar % 4].tones[2] * 2 : (760 + energy * 520 + gust * 420 + air * 380) * sc.windHz,
      t,
      sc.sing ? 0.6 : 0.25,
    )
    whistle.volume.gain.setTargetAtTime(
      ((0.006 + energy * 0.03) * (0.4 + gust) + air * 0.035) * (0.3 + 0.7 * slow) * (sc.sing ? 0.8 : 1),
      t,
      0.2,
    )
    // Board: low rumble on snow, carving hiss that follows edge, slip and braking.
    const grounded = 1 - air
    const edge = Math.abs(r.edge)
    const board = 0.35 + 0.65 * slow
    rumble.volume.gain.setTargetAtTime(grounded * energy * (0.09 + 0.08 * r.impulse) * board, t, 0.05)
    rumble.filter.frequency.setTargetAtTime(110 + energy * 70, t, 0.1)
    snow.filter.frequency.setTargetAtTime((1500 + 1700 * edge + 1300 * r.braking) * sc.snowHz, t, 0.05)
    snow.volume.gain.setTargetAtTime(
      grounded *
        energy *
        (0.07 + 0.2 * Math.abs(r.steer) + 0.12 * edge + 0.28 * r.braking + 0.25 * r.slip + 0.8 * r.impulse) *
        board,
      t,
      0.04,
    )
    carvePan.pan.setTargetAtTime(clamp(r.steer, -1, 1) * 0.3, t, 0.08)
    // Score: opens with speed and combo, closes for the question, slow motion and a bump.
    music.frequency.setTargetAtTime(
      r.waiting
        ? 590
        : (2600 + 3000 * Math.min(1, energy) + 1400 * combo) *
            (1 - 0.82 * r.focus) *
            (0.3 + 0.7 * slow) *
            sc.cut *
            muffle,
      t,
      0.11,
    )
    if (t >= sparkAt) {
      if (live() && !r.waiting) spark(t)
      sparkAt = t + (theme === 1 ? 0.9 : 0.45) + Math.random() * (theme === 1 ? 2.2 : 1.3) * (1 + calm)
    }
    if (t >= next - 0.03) {
      // Never catches up on missed steps: after a stall the score resumes from now.
      const now = Math.max(t, next)
      // Muted: keep counting so the phrase stays in place, but build no voices.
      if (live())
        scores[theme]({
          now,
          beat,
          step: beat % 16,
          bar: Math.floor(beat / 16),
          drive: !r.waiting && r.focus < 0.5 && slow > 0.6,
          level: r.waiting ? 0 : 0.6 + 0.4 * Math.min(1, energy),
          waiting: r.waiting,
          energy,
          combo,
        })
      next = now + sc.step * (1 + r.focus) * (1 + 0.5 * calm)
      beat++
    }
  }
  // Dodge (hit false): a pass-by whoosh on alternating sides and a note that
  // climbs the chapter's pentatonic with consecutive dodges. Light bump (hit
  // true): soft thud, snow puff, a small falling "oops" and a muffled score
  // for a moment. Round-robin variants and a 80 ms guard keep repeats fresh
  // and stop pile-ups when several obstacles land in one frame.
  let variant = 0
  function obstacle(hitIt: boolean) {
    const t = ctx.currentTime
    if (!live() || t - bumpAt < 0.08) return
    const gap = t - bumpAt
    bumpAt = t
    variant = (variant + 1) % 3
    const tones = keys[theme]
    const wobble = 1 + (Math.random() - 0.5) * 0.03
    if (hitIt) {
      dodges = 0
      muffle = 0.32
      dip(0.45, 0.22)
      note(130 * (1 + 0.05 * variant), 0.7, 0.22, 'sine', t, 52, fx, 0.003)
      hiss(t, 0.42, 0.34, 'lowpass', 1100 * wobble, 180, 0.7, fx, 0.004)
      hiss(t + 0.02, 0.25, 0.06, 'bandpass', 2600 * wobble, 1200, 1.5, fx, 0.01)
      const f = tones[variant] / 2
      note(f, 0.11, 0.26, 'triangle', t + 0.05, f * 0.94, fx)
      note(f * 1.19, 0.08, 0.22, 'triangle', t + 0.05, f * 1.12, fx)
      return
    }
    if (gap > 3) dodges = 0
    side = -side
    const pan = side > 0 ? panR : panL
    hiss(t, 0.3, 0.2, 'bandpass', 700 * wobble, 3000 + 400 * variant, 2.2, pan, 0.06)
    const f = tones[dodges % 5] * (dodges >= 5 ? 2 : 1)
    dodges = Math.min(dodges + 1, 9)
    note(f, 0.12, 0.22, 'sine', t + 0.07, f, pan, 0.003)
    note(f * 1.5, 0.05, 0.18, 'sine', t + 0.1, f * 1.5, pan, 0.003)
    if (theme === 1) note(f * 2.76, 0.012, 0.1, 'sine', t + 0.07, f * 2.76, hall, 0.002)
  }
  // Chapter entry: switches the score and plays the chapter's sting once,
  // even when update() saw the new chapter first or the call repeats.
  function passage(chapter: number) {
    enter(chapter)
    const t = ctx.currentTime
    if (!live() || (stung === theme && t - stungAt < 2.5)) return
    stung = theme
    stungAt = t
    stings[theme](t)
  }
  // Festive fanfare; in the harbour it also switches on the finale groove.
  function celebrate() {
    const t = ctx.currentTime
    fest = true
    if (!live() || t - partyAt < 1.2) return
    partyAt = t
    dip(0.35, 0.9)
    note(98, 0.6, 0.5, 'sine', t, 40, fx, 0.004)
    const hits: [number, number[], number][] = [
      [0, [392, 523.25, 659.25], 0.16],
      [0.14, [392, 523.25, 659.25], 0.16],
      [0.28, [523.25, 659.25, 783.99, 1046.5], 1.4],
    ]
    for (const [o, chord, length] of hits)
      for (const f of chord)
        for (const d of [0.996, 1.004]) note(f * d, 0.06, length, 'sawtooth', t + o, f * d, brass, 0.02)
    for (const o of [0.28, 0.42])
      for (const s of [0, 0.011, 0.023]) hiss(t + o + s, 0.09, 0.12, 'bandpass', 1500, 1200, 1.4, fx)
    hiss(t + 0.28, 1.6, 0.07, 'highpass', 6000, 4800, 0.5, fx, 0.005)
    ;[1046.5, 1174.66, 1318.5, 1479.98, 1567.98, 2093].forEach((f, j) => bell(f, 0.09, t + 0.4 + j * 0.06, 0.8))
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
    obstacle,
    passage,
    portal,
    celebrate,
    /** Master level 0..1 relative to the default mix; mute still wins. */
    volume: (v: number) => {
      base = 0.34 * clamp(v)
      if (!muted) out.gain.setTargetAtTime(base, ctx.currentTime, 0.02)
    },
    mute: (m: boolean) => {
      muted = m
      out.gain.setTargetAtTime(m ? 0 : base, ctx.currentTime, 0.02)
    },
    pause: () => ctx.suspend(),
    resume: () => ctx.resume(),
    end: () => {
      silence()
      reward(0)
    },
  }
}
