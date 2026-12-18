import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

mkdirSync('.cache', { recursive: true })
const navegador = await chromium.launch({ channel: 'chrome' })
const falhas = []
try {
  for (const offline of [true, false]) {
    const page = await navegador.newPage({
      viewport: { width: 320, height: 568 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => falhas.push(e.message))
    await page.addInitScript((bloqueado) => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
        return tipo.startsWith('webgl') ? null : get.call(this, tipo, ...args)
      }
      if (bloqueado)
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('indisponível')
          },
        })
    }, !offline)
    const url = pathToFileURL('Altitude.html').href
    const el = (s) => page.locator(s)
    const snap = (nome) => page.screenshot({ path: '.cache/' + nome + '.png' })
    try {
      await page.goto(url)
      await page.getByText('Começar em texto').tap()
      for (let i = 0; i < 8; i++) {
        if (i === 3 && offline) {
          await page.reload()
          await page.getByRole('button', { name: 'Continuar em texto' }).tap()
        }
        assert.match(await el('#mission').textContent(), new RegExp('^' + (i + 1) + '/8'))
        assert.ok(await el('#accept').isDisabled())
        if (!i) await snap('texto')
        await page.keyboard.press('2')
        assert.ok(await el('#accept').isEnabled())
        await page.keyboard.press('Enter')
      }
      await el('#at-final').waitFor()
      await snap('ambientes')
      await el('.at-sol').tap()
      await el('.at-stories').waitFor()
      await page.keyboard.press('ArrowRight')
      await el('[data-etapa="1"].at-stories').waitFor()
      await el('.at-controles button').last().tap()
      await el('#resultado-neve article').waitFor()
      await snap('cursos')
      await page.keyboard.press('Escape')
      await el('.at-stories').waitFor()
      if (offline) {
        await page.reload()
        await el('#ultimo').tap()
        await el('.at-stories').waitFor()
      }
      console.log('Sem WebGL, armazenamento', offline ? 'local' : 'bloqueado', 'OK')
    } catch (err) {
      await snap('erro-acesso')
      console.error(falhas, await el('body').innerText())
      throw err
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(falhas, [])
} finally {
  await navegador.close()
}
