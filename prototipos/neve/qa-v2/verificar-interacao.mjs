// Execute com o servidor de desenvolvimento local na porta 5191.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  const dest = resolve('qa-v2', process.argv[2] || 'previa-local')
  const snap = name => page.screenshot({ path: resolve(dest, name + '.png') })
  const tap = sel => page.locator(sel).tap()
  const state = () => page.evaluate(() => window.neve.state())
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination) window.master = this
      return connect.apply(this, args)
    }
  })
  await page.goto('http://127.0.0.1:5191/')
  await tap('#play')
  await tap('#pause')
  await tap('#skip')
  await tap('#sound')
  await page.waitForFunction(() => window.master.gain.value < 0.0001)
  await tap('#sound')
  await page.waitForFunction(() => window.neve.state().t > 3)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: x ? [{ x, y: 618 }] : [],
  })
  await touch('touchStart', 195)
  await touch('touchMove', 280)
  await page.waitForFunction(() => window.neve.state().x > 1)
  await snap('direita')
  await touch('touchMove', 105)
  await page.waitForFunction(() => window.neve.state().x < -1)
  await snap('esquerda')
  await touch('touchEnd')
  await tap('#pause')
  await page.waitForFunction(() => window.master.context.state === 'suspended')
  assert.ok((await state()).paused)
  await page.waitForTimeout(400)
  await snap('pausa')
  await tap('#resume')
  await touch('touchStart', 195)
  await touch('touchMove', 114)
  await page.waitForSelector('#question')
  await touch('touchEnd')
  await page.waitForTimeout(450)
  assert.ok(await page.locator('#accept').isDisabled())
  await tap('.answer:nth-child(3)')
  await tap('#pause')
  await tap('#resume')
  assert.equal(await page.locator('.answer:nth-child(3)').getAttribute('aria-pressed'), 'true')
  const held = await state()
  await page.evaluate(() => window.neve.skip(120))
  assert.deepEqual(held, await state())
  await tap('.answer:nth-child(2)')
  await page.evaluate(() => {
    const button = document.querySelector('#accept')
    button.click()
    button.click()
  })
  await page.waitForSelector('#ride')
  assert.equal((await state()).pick, 1)
  await page.waitForSelector('#finish')
  await tap('#again')
  await tap('#pause')
  await tap('#restart')
  assert.equal((await state()).score, 0)
  assert.equal((await state()).pick, -1)
  assert.deepEqual(errors, [])
  console.log('Toque, áudio, pausa, escolha e reinício validados.')
} finally {
  await browser.close()
}
