import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'

// Execute na pasta do protótipo, com o preview do app principal ativo.
mkdirSync('.cache', { recursive: true })
const b = await chromium.launch({ channel: 'chrome' })
const page = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const hash = (data) => createHash('sha256').update(data).digest('hex')
const snap = async (id) => page.screenshot({ path: '.cache/mobile-' + id + '.png' })
try {
  const res = await page.goto(process.argv[2] ?? 'http://127.0.0.1:4175/?rota', {
    waitUntil: 'domcontentloaded',
    timeout: 90000,
  })
  console.log(res.status(), await page.title())
  const tap = (s) => page.locator(s).tap()
  await tap('.ir-acao[data-visivel=true]')
  await tap('[data-jogo=altitude] button')
  await tap('.escolha-hq-comecar')
  const src = await page.locator('iframe[data-jogo=altitude]').getAttribute('src')
  const url = new URL(src, page.url())
  const html = await (await page.request.get(url.href)).text()
  const assets = new Map()
  for (const [rel, digest] of html.matchAll(/\.\/neve\/([a-f0-9]{20})\.webp/g)) {
    const bytes = await (await page.request.get(new URL(rel, url).href)).body()
    assert.equal(hash(bytes).slice(0, 20), digest)
    assets.set(rel, 'data:image/webp;base64,' + bytes.toString('base64'))
  }
  const data = html.replace(/\.\/neve\/[a-f0-9]{20}\.webp/g, (rel) => assets.get(rel))
  assert.equal(hash(data), hash(readFileSync('Altitude.html')))
  console.log('SHA256 conferido', hash(data), assets.size, 'WebP externos')
  const frame = page.frameLocator('iframe[data-jogo=altitude]')
  const el = (s) => frame.locator(s)
  await el('#guia[data-dica=direita]').waitFor({ timeout: 60000 })
  await snap('guia')
  const sess = await page.context().newCDPSession(page)
  async function touch(type, x, y) {
    await sess.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  }
  for (const lado of ['direita', 'esquerda']) {
    await el('#guia[data-dica=' + lado + ']').waitFor()
    const pt = await el('#' + lado).boundingBox()
    await touch('touchStart', pt.x + pt.width / 2, pt.y + pt.height / 2)
    await page.waitForTimeout(350)
    if (lado === 'direita') await el('#guia[data-dica=soltar]').waitFor()
    await touch('touchEnd')
  }
  for (let i = 0; i < 8; i++) {
    await el('#question').waitFor({ timeout: 65000 })
    await page.waitForTimeout(620)
    await snap('pergunta-' + i)
    const mission = await el('#mission').textContent()
    console.log(mission)
    assert.ok(mission.startsWith(i + 1 + '/8'))
    assert.ok(await el('#accept').isDisabled())
    await el('.answer')
      .nth(i % 3)
      .tap()
    if (i === 2) {
      await el('#pause').tap()
      await el('#resume').tap()
      assert.equal(await el('.answer[aria-pressed=true]').count(), 1)
    }
    await el('#accept').tap()
    await el('#question').waitFor({ state: 'hidden' })
    if ([0, 3, 6].includes(i)) {
      await el('#manobra').waitFor()
      await snap('voo-' + i)
      await page.keyboard.press('Space')
    }
    if (i === 1) {
      await page.goto(new URL('/?rota&altitude', page.url()).href)
      await el('#continuar').tap()
    }
  }
  await el('#at-final').waitFor({ timeout: 45000 })
  await snap('chegada')
  const resultado = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('tv-anchieta:resultados-altitude:v1')))
  assert.equal((await resultado()).length, 1)
  assert.deepEqual((await resultado())[0].resultado.respostas, [0, 1, 2, 0, 1, 2, 0, 1])
  await el('.at-locais button').nth(0).tap()
  await el('.at-locais button').nth(3).tap()
  assert.ok(await el('.at-locais button').nth(2).isDisabled())
  await el('.at-extra').tap()
  let extras = 0
  while ((await el('.at-extra').count()) && extras < 4) {
    await el('.at-extra').first().tap()
    await el('.at-sol').tap()
    extras++
    await page.waitForTimeout(160)
  }
  assert.ok(extras >= 2)
  await page.locator('#db-nome').waitFor()
  await page.waitForTimeout(900)
  await snap('cadastro')
  await page.keyboard.press('Escape')
  await el('#perfil').tap()
  await el('.at-sol').tap()
  await page.locator('#db-nome').waitFor()
  // Apenas no contexto descartável deste teste. Não envia dados para a instituição.
  await page.locator('#db-nome').fill('Exemplo Teste')
  await page.locator('#db-nascimento').fill('12052006')
  await page.locator('#db-escolaridade').selectOption({ index: 1 })
  await page.locator('#db-cidade').fill('Jundiaí')
  await page.locator('#db-telefone').fill('11912345678')
  await page.locator('#db-email').fill('exemplo@example.com')
  await page.locator('#db-aceite').tap()
  await page.locator('.db-enviar').tap()
  await el('.at-stories').waitFor()
  assert.equal((await resultado()).length, 1)
  const salvos = (await resultado())[0].resultado
  console.log(salvos)
  assert.equal(salvos.extras.length, extras)
  assert.equal(salvos.ambientes.length, 2)
  for (let i = 0; i < 7; i++) {
    await el('.at-stories[data-etapa="' + i + '"]').waitFor()
    await page.waitForTimeout(650)
    await snap('wrapped-' + i)
    if (i === 4) await el('.at-trajes button').first().tap()
    if (i === 6) {
      const download = page.waitForEvent('download')
      await el('.at-links a').tap()
      await (await download).saveAs('.cache/cartao.png')
    }
    await el('.at-stories footer .at-sol').tap()
  }
  await el('#resultado-neve article a').first().waitFor()
  await snap('interesses')
  await el('#resultado-neve select').selectOption('saude')
  await el('.outra-area a').first().scrollIntoViewIfNeeded()
  await snap('area')
  console.log('saúde', await el('.outra-area a').count())
  await el('#resultado-neve header button').last().tap()
  await el('#pieces').tap()
  await el('#backToScore').tap()
  await el('#livre').tap()
  await el('[data-livre="2"]').tap()
  await el('#finish').waitFor({ timeout: 45000 })
  assert.equal(await el('#skin').textContent(), 'Porto das Estrelas')
  assert.deepEqual((await resultado())[0].resultado, salvos)
  assert.equal((await resultado()).length, 1)
  await snap('livre')
  await el('#exitGame').tap()
  await page.locator('.jogos h1').waitFor()
  await page.evaluate(() => localStorage.setItem('tv-anchieta:vinheta-vista', '1'))
  await page.goto(new URL('/', page.url()).href)
  await page.getByText('Ver meus resultados').tap()
  await page.locator('.hi-card').first().tap()
  await el('.at-stories').waitFor()
  await page.waitForTimeout(750)
  await snap('revisao')
  await el('.at-stories footer button').first().tap()
  await page.locator('.hi-card').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS')
} catch (err) {
  await snap('erro')
  console.log(errors)
  throw err
} finally {
  await b.close()
}
