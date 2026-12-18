// Em prototipos/neve: node capturar.mjs <pasta> video|toque|quadros|sequencia|medir [auto|leve] [390x844] [0|1|2]
// --url http://localhost:5191/ usa o Vite e grava em .cache/filme. Sem URL usa o HTML offline.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { parseArgs } from 'node:util'
import assert from 'node:assert/strict'
const { positionals, values: { url } } = parseArgs({
  allowPositionals: true,
  options: { url: { type: 'string' } },
})
const [tag = 'previa-local', mode = 'video', quality = 'auto', size = '390x844', pick = '1'] = positionals
assert.ok(['video', 'medir', 'toque', 'quadros', 'sequencia'].includes(mode), 'Modo de captura desconhecido')
assert.match(size, /^[1-9]\d*x[1-9]\d*$/)
assert.match(pick, /^[012]$/)
assert.match(quality, /^(auto|leve)$/)
const [width, height] = size.split('x').map(Number)
// A referência em qa-v2/antes deve permanecer intacta, mesmo ao refazer a captura.
const folder = url || tag === 'antes' ? '.cache/filme/' + tag : 'qa-v2/' + tag
mkdirSync(folder, { recursive: true })
const file = url ? new URL(url) : pathToFileURL(resolve(tag === 'antes' ? 'qa-v2/antes/Altitude.html' : 'Altitude.html'))
file.searchParams.set('neve', quality)
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({
  viewport: { width, height },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
})
const events = []
page.on('pageerror', (e) => events.push(String(e)))
page.on('console', (msg) => {
  if (msg.type() === 'error') events.push(msg.text())
})
const film = mode === 'video'
const measure = mode === 'medir'
const maxSeconds = 150
let crossing = false, encoder
const tap = (selector) =>
  mode === 'toque' || crossing
    ? page
        .locator(selector)
        .evaluate((el) => {
          const b = el.getBoundingClientRect()
          return [b.x + b.width / 2, b.y + b.height / 2]
        })
        .then(([x, y]) => page.touchscreen.tap(x, y))
    : page.evaluate((s) => document.querySelector(s).click(), selector)
const visible = (selector) => page.locator(selector).isVisible()
const stageFor = [1, 1, 2, 2, 2, 3, 3, 3]
const selections = []
const answer = (i) => '.answer:nth-child(' + (i + 1) + ')'
async function choose() {
  const i = selections.length
  // O índice inicial continua configurável. A rotação exercita as três fotos.
  const choice = (Number(pick) + i) % 3
  assert.equal(await page.locator('#stage').textContent(), stageFor[i] + '/3')
  assert.ok((await page.locator('#mission').textContent()).startsWith((i + 1) + '/8 '))
  assert.ok(await page.locator('#accept').isDisabled())
  assert.equal(await page.locator('.answer[aria-pressed=true]').count(), 0)
  assert.equal(await page.locator('.answer img').evaluateAll(async imgs => {
    await Promise.all(imgs.map(img => img.decode()))
    return imgs.filter(img => img.naturalWidth).length
  }), 3)
  if (!film && !measure) await tap(answer((choice + 1) % 3))
  await tap(answer(choice))
  assert.equal(await page.locator('.answer[aria-pressed=true]').count(), 1)
  assert.equal(await page.locator(answer(choice)).getAttribute('aria-pressed'), 'true')
  assert.ok(await page.locator('#accept').isEnabled())
  selections.push(await page.locator(answer(choice) + ' .caption').textContent())
  console.log('Pista', stageFor[i], '·', i + 1, selections[i])
}
async function confirm() {
  await tap('#accept')
  assert.ok(!(await visible('#question')))
}
try {
  if (url) await page.routeWebSocket(/.*/, () => {}) // Vite não pode recarregar a partida durante o QA.
  if (measure)
    await page.addInitScript(() => {
      const original = requestAnimationFrame.bind(window)
      let gl, ext, pending
      window.gpuTimes = []
      window.requestAnimationFrame = (cb) =>
        original((t) => {
          if (!gl) {
            gl = document.querySelector('#alps')?.getContext('webgl2')
            ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2')
          }
          if (!ext || cb === window.measureFrame) return cb(t)
          if (pending && gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) {
            if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
              window.gpuTimes.push(gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6)
            gl.deleteQuery(pending)
            pending = null
          }
          if (pending || Math.floor(t / 100) % 3 !== 0) return cb(t)
          pending = gl.createQuery()
          gl.beginQuery(ext.TIME_ELAPSED_EXT, pending)
          try {
            cb(t)
          } finally {
            gl.endQuery(ext.TIME_ELAPSED_EXT)
          }
        })
      window.measureFrame = original
    })
  if (!measure)
    await page.addInitScript(() => {
      let seed = 741
      Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32)
      let queue = [],
        clock
      window.requestAnimationFrame = (cb) => queue.push(cb)
      window.step = (dt) => {
        clock = (clock ?? performance.now()) + dt
        const list = queue
        queue = []
        list.forEach((cb) => cb(clock))
      }
    })
  await page.goto(file.href)
  await page.waitForFunction(() => document.querySelector('#play')?.textContent.includes('Jogar'), null, {
    polling: 100,
    timeout: 15000,
  })
  await page.evaluate(() => document.fonts.ready)
  const gpu = await page.evaluate(() => {
    const gl = document.querySelector('#alps').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  console.log(gpu)
  crossing = !!(await page.locator('#destino').count())
  const legacy = !crossing && tag === 'antes'
  if (measure) {
    await page.locator('#play').tap()
    if (!legacy) {
      await page.locator('#pause').tap()
      await page.locator('#skip').tap()
    }
    await page.evaluate(() => {
      window.gpuTimes.length = 0
      window.samples = []
      const start = performance.now()
      let prev = start
      const stage = document.querySelector('#stage')
      let current = stage?.textContent
      window.passagens = []
      function sample(t) {
        if (prev - start > 1000) window.samples.push(t - prev)
        if (stage?.textContent !== current) {
          current = stage.textContent
          window.passagens.push({ stage: current, frameMs: t - prev, index: window.samples.length })
        }
        prev = t
        if (document.querySelector('#finish').hidden) window.measureFrame(sample)
        else window.elapsed = t - start
      }
      window.measureFrame(sample)
    })
    for (let i = 0; i < (crossing ? 8 : 1); i++) {
      await page.locator('#question').waitFor({ timeout: 45000 })
      await page.waitForTimeout(900)
      if (crossing) {
        await choose()
        await confirm()
      } else {
        await page.locator('.answer').nth(1).tap()
        await page.locator('#accept').tap()
      }
    }
    await page.waitForFunction(() => window.elapsed, null, { polling: 100, timeout: 45000 })
    const report = await page.evaluate(() => {
      const times = window.samples
      const canvas = document.querySelector('#alps')
      const passagens = window.passagens.map(({ stage, frameMs, index }) => ({
        stage, frameMs: +frameMs.toFixed(2),
        maxMs: +Math.max(...times.slice(index - 5, index + 6)).toFixed(2),
      }))
      times.sort((a, b) => a - b)
      const pct = (p) => +times[Math.floor(times.length * p)].toFixed(2)
      const gpu = window.gpuTimes.sort((a, b) => a - b)
      return {
        passagens,
        gpuSamples: gpu.length,
        gpuMedianMs: gpu[Math.floor(gpu.length * 0.5)] ?? null,
        frames: times.length,
        elapsedMs: window.elapsed,
        fps: +((1000 * times.length) / times.reduce((a, b) => a + b, 0)).toFixed(2),
        p50: pct(0.5),
        p95: pct(0.95),
        p99: pct(0.99),
        buffer: [canvas.width, canvas.height],
      }
    })
    assert.ok(await visible('#finish'))
    if (crossing) {
      report.pistas = Number((await page.locator('#stage').textContent()).split('/')[0])
      report.escolhas = selections
      report.resultado = await page.locator('#result').textContent()
    }
    console.log(report)
    writeFileSync(
      folder + '/' + quality + '.json',
      JSON.stringify({ gpu, width, height, quality, chrome: browser.version(), ...report }, null, 2),
    )
  } else {
    const fps = film ? 30 : 12
    // Sample the 60 Hz simulation without triggering the adaptive low-resolution preset.
    const advance = (dt) => page.evaluate(async (t) => {
      const steps = Math.max(1, Math.round(t / (1000 / 60)))
      for (let i = 0; i < steps; i++) window.step(t / steps)
      if (!document.querySelector('#destino')) return
      if (window.advanceAudio) await window.advanceAudio(t)
      if (window.syncAnimations) window.syncAnimations(t)
      if (!document.querySelector('#finish').hidden) return 'finish'
      if (!document.querySelector('#question').hidden) return 'question'
      const stage = document.querySelector('#stage').textContent
      if (stage !== '1/3' && window.qaPista && window.qaPista !== stage) {
        window.qaPista = stage
        return 'portal'
      }
      window.qaPista = stage
      return document.querySelector('#ride').hidden ? 'air' : 'ride'
    }, dt)
    await advance(0)
    const exe = film && ffmpeg()
    const output = folder + '/descida.mp4'
    const video = crossing ? folder + '/descida-' + process.pid + '.tmp.mp4' : output
    if (film) {
      encoder = spawn(
        exe,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-f',
          'image2pipe',
          '-framerate',
          String(fps),
          '-vcodec',
          'mjpeg',
          '-i',
          'pipe:0',
          '-c:v',
          'libx264',
          '-preset',
          'fast',
          '-crf',
          '22',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          '-an',
          video,
        ],
        { stdio: ['pipe', 'ignore', 'inherit'] },
      )
    }
    await tap('#look')
    await advance(80)
    if (film && crossing) await page.evaluate(installAudio, maxSeconds + 1)
    await tap('#play')
    if (!legacy) {
      await tap('#pause')
      await tap('#skip')
    }
    await tap('#pause')
    assert.ok(await visible('#resume'))
    if (!legacy) {
      await page.waitForTimeout(250)
      await page.screenshot({ path: folder + '/pausa.png' })
    }
    await tap('#resume')
    // A apresentação das fotos e dos portais também segue o tempo simulado.
    if (crossing) await page.evaluate(() => {
      let now = 0
      const starts = new WeakMap()
      window.syncAnimations = dt => {
        now += dt
        for (const animation of document.getAnimations()) {
          if (!starts.has(animation)) {
            starts.set(animation, now)
            animation.pause()
          }
          animation.currentTime = now - starts.get(animation)
        }
      }
    })
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, x, y = height * .68) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      })
    async function capture() {
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 94,
        optimizeForSpeed: true,
      })
      if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain')
    }
    let frames
    if (crossing) frames = await traverse({ advance, capture, touch, fps })
    else await single({ legacy, fps, advance, capture, touch })
    if (encoder) {
      encoder.stdin.end()
      assert.equal((await once(encoder, 'close'))[0], 0)
      if (crossing) {
        const pcm = Buffer.from(await page.evaluate(() => window.finishAudio()), 'base64')
        assert.equal(pcm.length, frames * 48000 / fps * 4)
        execFileSync(exe, [
          '-loglevel', 'error', '-y', '-i', video, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', 'pipe:0',
          '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', output,
        ], { input: pcm })
        unlinkSync(video)
        console.log(output, frames, 'quadros com som ·', frames / fps, 's')
      }
    }
    if (crossing) {
      await tap('#resultado-neve header button:last-child')
      await tap('#again')
      assert.ok(await visible('#ride'))
      assert.equal(await page.locator('#stage').textContent(), '1/3')
      assert.equal(await page.locator('#count').textContent(), '0')
    }
  }
  assert.deepEqual(events, [])
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await browser.close()
  if (events.length) console.error(events)
}

async function traverse({ advance, capture, touch, fps }) {
  const shot = (name) => page.screenshot({ path: folder + '/' + name + '.png' })
  let frames = 0
  async function next() {
    assert.ok(frames < maxSeconds * fps, 'Tempo excedido na travessia')
    const state = await advance(1000 / fps)
    if (film) await capture()
    frames++
    if (frames % (fps * 10) === 0) console.log(tag, frames / fps, 's')
    return state
  }
  async function hold(seconds) {
    for (let i = 0; i < Math.round(seconds * fps); i++) await next()
  }

  let held = 0, rideFrames = 0, maps = 0
  const coords = await page.locator('#pad button').evaluateAll(buttons =>
    buttons.map(b => {
      const r = b.getBoundingClientRect()
      return [r.x + r.width / 2, r.y + r.height / 2]
    }))
  async function steer(side) {
    if (held === side) return
    if (held) await touch('touchEnd')
    if (side) await touch('touchStart', ...coords[side < 0 ? 0 : 1])
    held = side
  }
  await shot('inicio')
  while (true) {
    const state = await next()
    if (state !== 'ride' && state !== 'portal') await steer(0)
    if (state === 'finish') break
    if (state === 'portal') {
      const stage = ++maps + 1
      assert.equal(selections.length, stage === 2 ? 2 : 5)
      assert.equal(await page.locator('#stage').textContent(), stage + '/3')
      assert.ok(await visible('#destino'))
      assert.ok(await visible('#ride'))
      await shot('portal-' + stage)
      rideFrames = 0
    } else if (state === 'question') {
      const n = selections.length + 1
      await hold(1.5)
      await shot('pergunta-' + n)
      await choose()
      await hold(1)
      await shot('escolha-' + n)
      await confirm()
    } else if (state === 'air' && await visible('#manobra.ideal')) {
      await tap('#manobra')
    } else if (state === 'ride') {
      if (rideFrames % (fps / 6) === 0) {
        const i = Math.floor(rideFrames * 6 / fps)
        const side = [1,0,0,0,-1,0,-1,0,0,0,1,0][i % 12]
        await steer(side)
      }
      rideFrames++
      if (rideFrames === 2) assert.ok(await visible('#direita.ativa'), 'Seta sem resposta')
      if (rideFrames === 2 * fps) await shot('pista-' + (maps + 1))
    }
    if (mode === 'sequencia' && state === 'air' && frames % 2 === 0) await shot(String(frames))
  }
  assert.equal(maps, 2)
  assert.equal(selections.length, 8)
  await hold(2)
  await shot('fim')
  const result = await page.locator('#result').textContent()
  assert.match(result, /de 120 coroas/)
  console.log(result)
  if (!(await visible('#at-final'))) await tap('#perfil')
  await page.locator('#at-final .at-sol').waitFor()
  await hold(1.5)
  await tap('#at-final .at-sol')
  for (let i = 0; i < 7; i++) {
    await page.locator('.at-stories[data-etapa="'+i+'"]').waitFor()
    await hold(2.2)
    await shot('wrapped-'+(i+1))
    await tap('.at-stories footer .at-sol')
  }
  assert.ok(await visible('#resultado-neve[open]'))
  const summary = await page.locator('#resultado-neve section').allTextContents()
  for (const choice of selections) assert.ok(summary.some(text => text.includes(choice)), choice)
  assert.ok(await page.locator('#resultado-neve article a').count())
  await hold(3)
  await shot('perfil')
  return frames
}

async function single({ legacy, fps, advance, capture, touch }) {
  const shots = new Map(
    Object.entries({
      0: 'inicio',
      2: 'largada',
      4.5: 'bosque',
      6: 'gelo',
      8: 'curva',
      10.5: 'vale',
      12: 'aproximacao',
      13.5: 'rampa',
      14.5: 'salto',
      15.5: 'manobra',
      16.5: 'pergunta',
      18: 'escolha',
      19: 'troca',
      20.5: 'retorno',
      21.6: 'pouso',
      24: 'vila',
      28: 'ponte',
      32.5: 'fim',
    }).map(([t, n]) => [Math.round(Number(t) * fps), n]),
  )
  if (!legacy) {
    shots.clear()
    for (const [name, at] of Object.entries({
      inicio: 0, largada: 1.2, bosque: 3.6, gelo: 5.1, curva: 7, vale: 9.2,
      aproximacao: 9.7, rampa: 10.45, salto: 11.1, manobra: 11.65, pergunta: 14,
      escolha: 15.3, troca: 16.3, retorno: 17.4, pouso: 18.05, portal: 18.6, vila: 21, ponte: 24, fim: 28,
    })) shots.set(Math.round(at * fps), name)
  }
  for (let f = 0; f <= fps * (legacy ? 33 : 28); f++) {
    const t = f / fps
    if (mode === 'toque') {
      if (t === 0.5) await touch('touchStart', width * 0.5)
      if (t >= 0.5 && t < 12 && f % 2 === 0)
        await touch('touchMove', width * (0.5 + 0.068 * Math.cos(t * 0.82)))
      if (t === 12) await touch('touchEnd')
    } else {
      if (t === 0.5) await page.mouse.move(width * 0.5, height * 0.68).then(() => page.mouse.down())
      if (t >= 0.5 && t < 12 && f % 2 === 0)
        await page.mouse.move(width * (0.5 + 0.068 * Math.cos(t * 0.82)), height * 0.68)
      if (t === 12) await page.mouse.up()
    }
    if (t === (legacy ? 17 : 14.5)) {
      assert.ok(await visible('#question'))
      assert.ok(await page.locator('#accept').isDisabled())
      if (!legacy) {
        assert.equal(await page.locator('.answer img').evaluateAll(imgs => imgs.filter(i => i.naturalWidth).length), 3)
        await tap('.answer:nth-child(' + ((Number(pick) + 1) % 3 + 1) + ')')
      }
      await tap('.answer:nth-child(' + (Number(pick) + 1) + ')')
      assert.equal(await page.locator('.answer[aria-pressed=true]').count(), 1)
    }
    if (t === (legacy ? 18 : 15.5)) await tap('#accept')
    await advance(1000 / fps)
    if (
      mode === 'sequencia' &&
      ((t > 4 && t < 6) || (t > 11 && t < 14) || (t >= 17 && t <= 19)) &&
      f % 2 === 0
    )
      await page.screenshot({ path: folder + '/' + f + '.png' })
    if (shots.has(f)) {
      if (shots.get(f) === 'pergunta') await page.waitForTimeout(330)
      await page.screenshot({ path: folder + '/' + shots.get(f) + '.png' })
    }
    if (film) await capture()
    if (f % (fps * 5) === 0) console.log(tag, t)
  }
  assert.ok(await visible('#finish'))
  assert.equal(
    await page.locator('#skin').textContent(),
    (legacy ? ['Chama solar', 'Aurora rosa', 'Pulso polar'] : ['Circuito solar', 'Ateliê neon', 'Órbita do saber'])[pick],
  )
  console.log(await page.locator('#skin').textContent(), await page.locator('#result').textContent())
  await tap('#again')
  await advance(30)
  assert.ok(await visible('#ride'))
  assert.equal(await page.locator('#count').textContent(), '0')
}

// O sintetizador do jogo agenda sons por currentTime. Renderize o mesmo grafo até
// cada quadro, sem usar o microfone ou depender da velocidade do Chrome/FFmpeg.
function installAudio(seconds) {
  const ctx = new OfflineAudioContext(2, seconds * 48000, 48000)
  const suspend = ctx.suspend.bind(ctx)
  const resume = ctx.resume.bind(ctx)
  let rendering, time = 0, active = false
  window.AudioContext = function () {
    return ctx
  }
  Object.defineProperty(ctx, 'state', { get: () => active ? 'running' : 'suspended' })
  ctx.resume = async () => { active = true }
  ctx.suspend = async () => { active = false }
  window.advanceAudio = async dt => {
    if (!active) throw new Error('O sintetizador não iniciou')
    time += dt / 1000
    const paused = suspend(time)
    if (rendering) await resume()
    else rendering = ctx.startRendering()
    await paused
  }
  window.finishAudio = async () => {
    await resume()
    const buffer = await rendering
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
    const samples = Math.round(time * buffer.sampleRate)
    const pcm = new Int16Array(2 * samples)
    const quantize = x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)
    let peak = 0
    for (let i = 0; i < samples; i++) {
      pcm[2 * i] = quantize(left[i])
      pcm[2 * i + 1] = quantize(right[i])
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
    }
    if (!(peak > 0.001)) throw new Error('Trilha inválida ou silenciosa')
    const reader = new FileReader()
    const data = new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.onerror = () => reject(reader.error)
    })
    reader.readAsDataURL(new Blob([pcm]))
    return data
  }
}

function ffmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
    return 'ffmpeg'
  } catch {
    return execFileSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
      encoding: 'utf8',
    }).trim()
  }
}
