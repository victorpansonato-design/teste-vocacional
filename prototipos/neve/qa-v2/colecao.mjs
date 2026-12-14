import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const dir = resolve('qa-v2',process.argv[2] || 'treino')
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors = []
  page.on('pageerror', e=> errors.push(e.message))
  page.setDefaultTimeout(16000)
  const tap = selector => page.locator(selector).tap()
  const snap = async name=>{
    await page.waitForTimeout(500)
    await page.screenshot({path:resolve(dir,name+'.png')})
  }
  const file = pathToFileURL(resolve('Altitude.html')).href
  const offline = process.argv.includes('--offline')
  for (let i=0;i<3;i++) {
    await page.goto(offline ? file : 'http://127.0.0.1:5191/')
    await tap('#play')
    await tap('#pause')
    await tap('#skip')
    if (!offline) {
      await page.evaluate(()=>{ window.neve.freeze(true);window.neve.skip(13) })
    }
    await tap('.answer:nth-child('+(i+1)+')')
    await tap('#accept')
    if (!offline) await page.evaluate(()=>window.neve.skip(15))
    await tap('#pieces')
    await page.locator('#set-'+i+'[aria-selected=true]').waitFor()
    assert.match(await page.innerText('#collectionCount'),new RegExp((i+1)+' de 3'))
    if (i===0) {
      await tap('#set-2')
      await snap('dica')
      assert.ok(await page.locator('#turnPiece').isHidden())
      await tap('#clearHistory')
      await tap('#confirmClear [value=cancel]')
      assert.match(await page.innerText('#collectionCount'),/1 de 3/)
    }
  }
  await tap('#set-1')
  await tap('#shelf [data-slot="2"]')
  await snap('colecao')
  await page.setViewportSize({width:844,height:390})
  await snap('paisagem')
  await page.setViewportSize({width:320,height:568})
  await tap('#clearHistory')
  await snap('apagar')
  await tap('#confirmClear [value=clear]')
  await page.locator('#sets .locked').first().waitFor()
  assert.match(await page.innerText('#collectionCount'),/0 de 3/)
  assert.equal(await page.locator('#sets .locked').count(),2)
  await tap('#backToScore')
  await tap('#again')
  assert.ok(await page.locator('#guia').isHidden())
  assert.deepEqual(errors,[])
  console.log('Coleção, persistência após recarregar, dicas, cancelamento, exclusão e replay OK')
} finally {await browser.close()}
