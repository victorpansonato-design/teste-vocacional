import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.location().url.slice(0,120)+' '+msg.text())})
  const folder=resolve('qa-v2',process.argv[2]||'previa-local')
  async function step(dt,name) {
    await page.evaluate(t=>window.neve.skip(t),dt)
    await page.waitForTimeout(400)
    await page.screenshot({path:resolve(folder,name+'.png')})
  }
  for (const key of ['manha','tarde','crepusculo','vila','auto']) {
    await page.goto('http://127.0.0.1:5191/?luz='+key)
    await page.locator('#play:enabled').waitFor({timeout:15000})
    await page.evaluate(()=>{window.neve.freeze(true);document.querySelector('#play').click(); document.querySelector('#pause').click();document.querySelector('#skip').click()})
    await step(3,'luz/'+key)
    if(key==='auto') {
      await step(10,'pergunta')
      await page.locator('.answer').nth(1).tap()
      await step(0,'escolha')
      await page.locator('#accept').tap()
      await step(.83,'troca')
      await step(1.8,'pouso')
      await step(2.18,'lojas')
      await step(2.87,'ponte')
      await step(1.36,'torre')
      await step(3,'fim')
      assert.ok(await page.locator('#finish').isVisible())
    }
  }
  assert.deepEqual(errors,[])
  console.log('Quatro iluminações mais o percurso automático.')
} finally {await browser.close()}
