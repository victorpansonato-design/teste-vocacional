// Vite da neve. Acelera a simulação sem mudar a distância ou as decisões.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

mkdirSync('.cache/hud', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const foto = nome => page.screenshot({ path: '.cache/hud/' + nome + '.png' })
  const el = s => page.locator(s)
  const avancar = dt => page.evaluate(t => window.neve.skip(t), dt)
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:5191/')
  await page.waitForFunction(() => window.neve)
  await page.evaluate(() => window.neve.freeze(true))
  await el('#play').tap()
  await avancar(0.8)
  await foto('treino')
  await avancar(1)
  assert.ok(await page.evaluate(() => window.neve.state().s > 24))
  await avancar(2.6)
  await foto('esquerda')
  await avancar(3)
  assert.equal(await el('#pular').isVisible(), false)
  const tamanhos = [[390,844],[320,568],[360,640],[375,667],[430,932],[740,360]]
  for (let i=0;i<8;i++) {
    await avancar(24)
    await el('#question').waitFor()
    await page.waitForTimeout(570)
    assert.ok((await el('#mission').innerText()).startsWith(i+1+'/8'))
    for (const [width,height] of tamanhos) {
      await page.setViewportSize({width,height})
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
      if (i<2 || width===390) {
        await page.waitForTimeout(310)
        await foto('q'+i+'-'+width)
      }
      const [titulo,opcoes,confirmar,apoio,som] = await Promise.all(['#invite','.answers','#accept','#apoio','#sound'].map(s=>el(s).boundingBox()))
      const id = [i,width,height].join('-')
      assert.ok(apoio.x+apoio.width <= som.x, id+' áudio')
      assert.ok(titulo.y+titulo.height <= opcoes.y, id+' pergunta')
      if (height>540) {
        assert.ok(opcoes.y+opcoes.height < height*0.53, id+' fotos no alto')
        assert.ok(confirmar.y > height*0.78 && confirmar.y+confirmar.height<=height, id+' confirmação')
      }
    }
    await page.setViewportSize({width:390,height:844})
    if (i===0) {
      await el('#texto').tap()
      await foto('texto')
      await el('#texto').tap()
    }
    await page.waitForTimeout(320)
    const molduras = () => el('.answer').evaluateAll(opcoes => opcoes.map(botao => {
      const css = getComputedStyle(botao)
      const { x, y, width, height } = botao.getBoundingClientRect()
      return { borda: css.borderTopWidth, sombra: css.boxShadow, x, y, width, height }
    }))
    const antes = await molduras()
    assert.ok(antes.every(b => b.borda === '0px' && b.sombra === 'none'))
    for (const indice of [(i + 1) % 3, i % 3]) {
      await el('.answer').nth(indice).tap()
      const depois = await molduras()
      assert.match(depois[indice].sombra, /rgb\(255, 202, 10\)/)
      assert.deepEqual(depois, antes.map((b,j) => j === indice ? {...b, sombra:depois[j].sombra} : b))
    }
    if (i===0) {
      await page.waitForTimeout(300)
      await foto('selecionada')
    }
    await el('#accept').tap()
  }
  assert.deepEqual(errors,[])
  console.log('8 decisões × 6 telas, tutorial em movimento e modo texto OK')
} finally { await browser.close() }
