// Usa dados sintéticos em contextos descartáveis, com o preview de produção ativo.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { gravarTrecho } from './retomada.ts'
import { Travessia } from './travessia.ts'
mkdirSync('.cache', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const base = process.argv[2] ?? 'http://127.0.0.1:4175/'
const erros = []
try {
  for (const comHQ of [false, true]) {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 360, height: 740 },
    })
    page.on('pageerror', (e) => erros.push(e.message))
    const jogo = page.frameLocator('iframe[data-jogo=altitude]')
    const partida = JSON.stringify({
      guia: 'nina',
      personagem: 'lia',
      respostas: { oficina: ['prototipo'] },
      em: new Date().toISOString(),
    })
    if (comHQ)
      await page.addInitScript((p) => {
        if (window === top) localStorage.setItem('tv-anchieta:partida', p)
      }, partida)
    const inicio = performance.now()
    await page.goto(new URL(comHQ ? '?rota' : '?rota&altitude', base).href, { waitUntil: 'domcontentloaded' })
    if (comHQ) await page.getByText('Jogar Altitude sem perder a HQ').tap()
    await jogo.locator('#direita').waitFor()
    if (!comHQ)
      console.log('Atalho local até o controle visível', Math.round(performance.now() - inicio), 'ms')
    await page.screenshot({ path: '.cache/entrada.png' })
    await jogo.locator('#pause').tap()
    await jogo.locator('#exitGame').tap()
    await page.locator('.jogos h1').waitFor()
    if (comHQ) {
      await page.locator('[data-jogo=predio] button').tap()
      await page.locator('.escolha-hq-comecar').tap()
      await page.getByText('Continuar de onde parei').waitFor()
      assert.equal(await page.evaluate(() => localStorage.getItem('tv-anchieta:partida')), partida)
      console.log('Retorno à HQ com a partida original preservada')
    }
    await page.close()
  }
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } })
  page.on('pageerror', (e) => erros.push(e.message))
  const viagem = new Travessia()
  for (const resposta of [0, 1]) {
    for (let i = 0; i < 30 * 120 && !viagem.atual.waiting; i++) viagem.atual.tick(1 / 120)
    assert.equal(viagem.atual.choose(resposta), true)
  }
  let pontoSeguro
  const acessoLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { setItem: (chave, dados) => { pontoSeguro = { chave, dados } } },
  })
  try {
    assert.equal(gravarTrecho(viagem, 'casual', 0, 0, 0), true)
  } finally {
    if (acessoLocalStorage) Object.defineProperty(globalThis, 'localStorage', acessoLocalStorage)
    else delete globalThis.localStorage
  }
  await page.addInitScript(({ chave, dados }) => {
    if (window === top) return
    if (!sessionStorage.getItem('teste-altitude:retomada')) {
      localStorage.setItem(chave, dados)
      sessionStorage.setItem('teste-altitude:retomada', '1')
    }
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
      return tipo.startsWith('webgl') ? null : get.call(this, tipo, ...args)
    }
  }, pontoSeguro)
  const jogo = page.frameLocator('iframe[data-jogo=altitude]')
  const lista = () => page.evaluate(() => JSON.parse(localStorage.getItem('tv-anchieta:resultados-altitude:v1')))
  await page.goto(new URL('?rota&altitude', base).href)
  await jogo.getByRole('button', { name: 'Continuar em texto' }).tap()
  assert.match(await jogo.locator('#mission').innerText(), /^3\/8/)
  await page.reload()
  await jogo.getByRole('button', { name: 'Continuar em texto' }).tap()
  for (let i = 2; i < 8; i++) {
    await jogo.locator('.answer').nth(i % 3).tap()
    await jogo.locator('#accept').tap()
  }
  await jogo.locator('.at-sol').tap()
  await page.locator('#db-nome').waitFor()
  assert.equal(await jogo.locator('.at-stories').count(), 0)
  const antes = await lista()
  assert.equal(antes.length, 1)
  assert.equal(antes[0].resultado.somenteEscolhas, true)
  assert.deepEqual(antes[0].resultado.respostas, [0, 1, 2, 0, 1, 2, 0, 1])
  await page.keyboard.press('Escape')
  await jogo.locator('#exitGame').tap()
  await page.locator('.jogos h1').waitFor()
  await page.evaluate(() => localStorage.setItem('tv-anchieta:vinheta-vista', '1'))
  await page.goto(base)
  await page.getByText('Ver meus resultados').tap()
  await page.locator('.hi-card').tap()
  await page.locator('#db-nome').waitFor()
  assert.equal(await jogo.locator('.at-stories').count(), 0)
  await page.keyboard.press('Escape')
  const cartao = page.locator('.hi-card')
  await cartao.waitFor()
  assert.equal(await cartao.evaluate((n) => document.activeElement === n), true)
  assert.deepEqual(await lista(), antes)
  console.log('Retomada sem WebGL · resultado salvo · cadastro cancelado e foco devolvido ao histórico')
  assert.deepEqual(erros, [])
} finally {
  await browser.close()
}
