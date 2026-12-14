// Teste local da página exportada. O relógio virtual é exclusivo da gravação.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [tag = 'previa-local', mode = 'video', quality = 'auto', size = '390x844', pick = '1'] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
const folder = 'qa-v2/' + tag
mkdirSync(folder, { recursive: true })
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
const file = pathToFileURL(resolve(tag === 'antes' ? folder + '/Altitude.html' : 'Altitude.html'))
file.searchParams.set('neve', quality)
const film = mode === 'video'
const measure = mode === 'medir'
const tap = (selector) =>
  mode === 'toque'
    ? page
        .locator(selector)
        .evaluate((el) => {
          const b = el.getBoundingClientRect()
          return [b.x + b.width / 2, b.y + b.height / 2]
        })
        .then(([x, y]) => page.touchscreen.tap(x, y))
    : page.evaluate((s) => document.querySelector(s).click(), selector)
const visible = (selector) => page.locator(selector).isVisible()
try {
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
  if (measure) {
    await page.locator('#play').tap()
    if (tag !== 'antes') {
      await page.locator('#pause').tap()
      await page.locator('#skip').tap()
    }
    const report = await page.evaluate(async () => {
      const times = [],
        canvas = document.querySelector('#alps')
      const start = performance.now()
      let prev = start
      let held = 0
      while (prev - start < 36000 && document.querySelector('#finish').hidden) {
        const t = await new Promise(window.measureFrame)
        if (!document.querySelector('#question').hidden) {
          if (!held) held = t
          if (t - held >= 900) {
            document.querySelectorAll('.answer')[1].click()
            document.querySelector('#accept').click()
          }
        }
        if (prev - start > 1000) times.push(t - prev)
        prev = t
      }
      times.sort((a, b) => a - b)
      const pct = (p) => +times[Math.floor(times.length * p)].toFixed(2)
      const gpu = window.gpuTimes.sort((a, b) => a - b)
      return {
        gpuSamples: gpu.length,
        gpuMedianMs: gpu[Math.floor(gpu.length * 0.5)] ?? null,
        frames: times.length,
        elapsedMs: prev - start,
        fps: +((1000 * times.length) / times.reduce((a, b) => a + b, 0)).toFixed(2),
        p50: pct(0.5),
        p95: pct(0.95),
        p99: pct(0.99),
        buffer: [canvas.width, canvas.height],
      }
    })
    assert.ok(await visible('#finish'))
    console.log(report)
    writeFileSync(
      folder + '/' + quality + '.json',
      JSON.stringify({ gpu, width, height, quality, chrome: browser.version(), ...report }, null, 2),
    )
  } else {
    const fps = film ? 30 : 12
    // Sample the 60 Hz simulation without triggering the adaptive low-resolution preset.
    const advance = (dt) => page.evaluate((t) => {
      const steps = Math.max(1, Math.round(t / (1000 / 60)))
      for (let i = 0; i < steps; i++) window.step(t / steps)
    }, dt)
    await advance(0)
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
    const legacy = tag === 'antes'
    if (!legacy) {
      shots.clear()
      for (const [name, at] of Object.entries({
        inicio: 0, largada: 1.2, bosque: 3.6, gelo: 5.1, curva: 7, vale: 9.2,
        aproximacao: 9.7, rampa: 10.45, salto: 11.1, manobra: 11.65, pergunta: 14,
        escolha: 15.3, troca: 16.3, retorno: 17.4, pouso: 18.05, portal: 18.6, vila: 21, ponte: 24, fim: 28,
      })) shots.set(Math.round(at * fps), name)
    }
    let encoder
    if (film) {
      const exe =
        process.env.FFMPEG ||
        execFileSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
          encoding: 'utf8',
        }).trim()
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
          'veryfast',
          '-crf',
          '17',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          '-an',
          folder + '/descida.mp4',
        ],
        { stdio: ['pipe', 'ignore', 'inherit'] },
      )
    }
    await tap('#look')
    await advance(80)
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
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, x) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: height * 0.68 }],
      })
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
      if (film) {
        const { data } = await cdp.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality: 94,
          optimizeForSpeed: true,
        })
        if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain')
      }
      if (f % (fps * 5) === 0) console.log(tag, t)
    }
    if (encoder) {
      encoder.stdin.end()
      assert.equal((await once(encoder, 'close'))[0], 0)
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
  assert.deepEqual(events, [])
} finally {
  await browser.close()
  if (events.length) console.error(events)
}
