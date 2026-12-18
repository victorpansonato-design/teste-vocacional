// npm run dev nesta pasta. O salto no tempo só existe no servidor de desenvolvimento.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { interpretar, lerResultado } from './perfil.ts'

mkdirSync('.cache', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const falhas = []
const respostas = [0, 0, 0, 0, 1, 1, 0, 2]
let leitura
try {
  for (const modo of ['desafio', 'assistida', 'casual', 'sem-pista']) {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: modo === 'assistida' ? { width: 432, height: 768 } : { width: 320, height: 568 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(12000)
    const el = (s) => page.locator(s)
    const foto = (nome) => page.screenshot({ path: '.cache/' + modo + '-' + nome + '.png' })
    page.on('pageerror', (e) => falhas.push(e.message))
    const pular = () => page.evaluate(() => window.neve.skip(32))
    try {
      await page.goto(process.argv[2] ?? 'http://127.0.0.1:5191/')
      await page.waitForFunction(() => window.neve)
      await page.evaluate(() => window.neve.freeze(true))
      await el('#modos').tap()
      await el('#' + modo).tap()
      if (modo === 'casual') {
        await el('#ajustes').tap()
        await page.keyboard.press('Escape')
        await el('#break').waitFor({ state: 'hidden' })
        await el('#pause').tap()
        await foto('pausa')
        await el('#mudar').tap()
        await el('#fechar-modos').tap()
        await el('#skip').tap()
      }
      const cdp = await page.context().newCDPSession(page)
      for (const [i, r] of respostas.entries()) {
        const reter = i === 0 && modo === 'desafio'
        if (reter) {
          const b = await el('#direita').boundingBox()
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
          })
        }
        if (modo !== 'sem-pista') await pular()
        if (reter) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await el('#question').waitFor()
        if (i === 0) await foto('pergunta')
        assert.equal(await el('.answer[aria-pressed=true]').count(), 0)
        assert.ok(await el('#accept').isDisabled())
        assert.ok((await el('#mission').innerText()).startsWith(i + 1 + '/8'))
        await page.keyboard.press(String(r + 1))
        await page.keyboard.press('Enter')
      }
      if (modo !== 'sem-pista') await pular()
      await el('#finish').waitFor()
      await foto('fim')
      await el('#at-final').waitFor()
      await el('.at-sol').tap()
      await el('.at-stories').waitFor()
      const dados = lerResultado(await page.evaluate(() => localStorage.getItem('altitude.ultimo.v1')))
      assert.deepEqual(dados.respostas, respostas)
      const perfil = interpretar(dados)
      assert.equal(perfil.destaques.length, 4)
      if (leitura) assert.deepEqual(perfil, leitura)
      leitura = perfil
      if (modo === 'sem-pista') assert.doesNotMatch(await el('.at-stories').innerText(), /coroas/i)
      for (let i = 0; i < 7; i++) {
        await el('.at-stories[data-etapa="' + i + '"]').waitFor()
        if (i === 6) await el('.at-previa').waitFor()
        if (i === 2 || i === 6) await foto('etapa-' + i)
        assert.ok(await el('.at-conteudo').evaluate((n) => n.scrollWidth <= n.clientWidth + 1))
        await el('.at-stories footer .at-sol').tap()
      }
      await el('#resultado-neve article').first().waitFor()
      console.log(modo, dados.coroas, 'coroas · empate preservado · 7 telas')
    } catch (e) {
      await foto('erro')
      console.log(falhas, await el('body').innerText())
      throw e
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(falhas, [])
} finally {
  await browser.close()
}
