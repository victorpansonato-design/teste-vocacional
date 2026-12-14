import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const file=pathToFileURL(resolve('Altitude.html'))
  file.searchParams.set('atelier','')
  await page.goto(file.href)
  const snap=async name=>{
    await page.waitForTimeout(430)
    await page.screenshot({path:resolve('qa-v2',process.argv[2]||'previa-local','atelier',name+'.png')})
  }
  const outfits=page.locator('#rack button')
  for(const [i,name] of ['base','solar','aurora','polar'].entries()){
    await outfits.nth(i).tap()
    assert.equal(await outfits.nth(i).getAttribute('aria-pressed'),'true')
    await snap(name)
  }
  await outfits.first().tap()
  await page.locator('#turn button').first().tap()
  await snap('costas')
  for(const name of ['perfil','frente','lado']){
    for(let j=0;j<10;j++)await page.keyboard.press('ArrowRight')
    await snap(name)
  }
  await page.locator('#turn button').nth(1).tap()
  await snap('curva')
  await page.locator('#turn button').nth(3).tap()
  await snap('pouso')
  assert.deepEqual(errors,[])
  console.log('Giro, poses e peças conferidos.')
} finally {await browser.close()}
