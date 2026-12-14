// Run from prototipos/neve after building. Unlike capturar.mjs, this uses wall time.
// Only Chrome's game tab and the game's own Web Audio bus are recorded.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { gems } from '../run.ts'

const dir = resolve('qa-v2', process.argv[2] || 'previa-local')
// Optional measured offset for sessions with a delayed first video frame.
const delay = Number(process.argv[3] ?? 0)
assert.ok(Number.isInteger(delay) && delay >= 0 && delay <= 5000)
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const frames = []
const errors = []
let recorded
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
  })
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination && !window.endRecording) {
        const destination = this.context.createMediaStreamDestination()
        connect.call(this, destination)
        const recorder = new MediaRecorder(destination.stream, { mimeType: 'audio/webm;codecs=opus' })
        const chunks = []
        recorder.ondataavailable = e => chunks.push(e.data)
        const stamp = () => (performance.timeOrigin + performance.now()) / 1000
        const start = stamp()
        recorder.start()
        window.endRecording = () => new Promise(resolve => {
          const end = stamp()
          recorder.onstop = async () => {
            const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer())
            let data = ''
            for (let i = 0; i < bytes.length; i += 8192)
              data += String.fromCharCode(...bytes.subarray(i, i + 8192))
            resolve({ start, end, audio: btoa(data) })
          }
          recorder.stop()
        })
      }
      return connect.apply(this, args)
    }
  })
  const trace = process.argv.includes('--guiada')
  await page.goto(trace ? 'http://127.0.0.1:5191/' : pathToFileURL(resolve('Altitude.html')).href)
  await page.locator('#play:enabled').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const cdp = await page.context().newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ sessionId, data, metadata }) => {
    frames.push({ time: metadata.timestamp, jpg: Buffer.from(data, 'base64') })
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93 })
  const drive = async (duration, frequency, tutorial=false) => {
    await page.mouse.move(195, 570)
    await page.mouse.down()
    const start = performance.now()
    let last
    while (performance.now() - start < duration) {
      const t = (performance.now() - start) / 1000
      let turn = Math.cos(t * frequency + .15) * .51
      if (trace) {
        // Read the route and steer only through pointer events.
        const state = await page.evaluate(()=>window.neve.state())
        if (tutorial && state.s > 56) break
        if (state.t >= 14 && state.t < 19.5) break
        const target = gems.find(c=>c.s > state.s + 1)
        const vx = last ? (state.x-last.x)/Math.max(.025,t-last.time) : 0
        turn = target ? Math.max(-1,Math.min(1,(target.x-state.x)*.95-vx*.13)) : 0
        last = {...state,time:t}
      }
      await page.mouse.move(195 + 54.6 * turn, 570)
      await page.waitForTimeout(25)
    }
    await page.mouse.up()
  }
  await page.locator('#play').tap()
  if (process.argv.includes('--treino')) {
    const cue = step => page.locator('#guia[data-dica="'+step+'"]').waitFor()
    await cue('direita')
    await page.waitForTimeout(1800)
    await page.mouse.move(183,613)
    await page.mouse.down()
    await page.mouse.move(236,613,{steps:12})
    await cue('soltar')
    await page.waitForTimeout(1150)
    await page.mouse.up()
    if (trace) await drive(4100, .87, true)
    await cue('esquerda')
    await page.waitForTimeout(1370)
    await page.mouse.move(202,580)
    await page.mouse.down()
    await page.mouse.move(164,580,{steps:9})
    await page.locator('#guia:is([data-dica=boa],[data-dica=turbo])').waitFor()
    await page.waitForTimeout(170)
    await page.mouse.up()
  } else {
    await page.locator('#pause').tap()
    await page.locator('#skip').tap()
  }
  await drive(11000, .87)
  await page.locator('#question').waitFor()
  await page.waitForTimeout(1450)
  const showcase = process.argv.includes('--vitrine')
  await page.locator('.answer').nth(showcase ? 0 : 1).tap()
  await page.waitForTimeout(1100)
  await page.locator('#accept').tap()
  await page.locator('#ride').waitFor()
  await drive(8000, 1.06)
  await page.locator('#finish').waitFor()
  await page.waitForTimeout(1700)
  if (showcase) {
    await page.locator('#pieces').tap()
    for (let i=0;i<3;i++){
      await page.locator('#shelf [data-slot="'+i+'"]').tap()
      await page.waitForTimeout(660)
      await page.mouse.move(67,392)
      await page.mouse.down()
      await page.mouse.move(296,423,{steps:52})
      await page.mouse.up()
      await page.waitForTimeout(500)
    }
    await page.locator('#backToScore').tap()
    await page.waitForTimeout(830)
  }
  recorded = await page.evaluate(() => window.endRecording())
  await cdp.send('Page.stopScreencast')
  console.log(await page.locator('#result').innerText(), frames.length, 'quadros capturados')
  if (trace) assert.ok(Number((await page.locator('#result').innerText()).split(' ').at(-1)) >= 5)
  assert.deepEqual(errors, [])
  assert.ok(frames.length > 100 && recorded.audio.length > 1000)
} finally {
  await browser.close()
}
// Resample by capture timestamp, preserving pauses and slow frames.
const audio = resolve(dir, 'som.webm')
writeFileSync(audio, Buffer.from(recorded.audio, 'base64'))
const encoder = spawn(process.env.FFMPEG || 'ffmpeg', [
  '-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
  '-i',audio,'-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',
  '-af', 'adelay=' + delay + ':all=1', '-c:a','aac','-b:a','160k','-movflags','+faststart',resolve(dir,'partida.mp4'),
], { stdio: ['pipe','ignore','inherit'] })
let index = 0
for (let t = recorded.start; t < recorded.end; t += 1/30) {
  while (index + 1 < frames.length && frames[index + 1].time <= t) index++
  if (!encoder.stdin.write(frames[index].jpg)) await once(encoder.stdin, 'drain')
}
encoder.stdin.end()
assert.equal((await once(encoder, 'close'))[0], 0)
console.log('Duração', recorded.end - recorded.start, 's')
