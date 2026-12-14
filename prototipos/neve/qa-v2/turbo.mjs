import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { gems } from '../run.ts'

const folder = resolve('qa-v2',process.argv[2] || 'previa-local')
const browser = await chromium.launch({channel:'chrome'})
try {
  for (const [width,height,reducedMotion] of [[390,844,'no-preference'],[320,568,'reduce']]) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion,hasTouch:true,isMobile:true})
    const errors = []
    page.on('pageerror', e=>errors.push(e.message))
    await page.goto('http://127.0.0.1:5191/')
    await page.locator('#play:enabled').waitFor()
    await page.evaluate(()=>{window.neve.freeze(true);document.querySelector('#play').click();document.querySelector('#pause').click();document.querySelector('#skip').click()})
    const snap = async name=>{
      await page.waitForTimeout(180)
      await page.screenshot({path:resolve(folder,width+'-'+name+'.png')})
    }
    const advance = seconds=>page.evaluate(dt=>{window.neve.skip(dt);return window.neve.state()},seconds)
    let state=await advance(0), velocity=0
    await page.mouse.move(width/2,height*.64)
    await page.mouse.down()
    for(let i=0;i<120 && !state.boosting;i++){
      const target=gems[state.score]
      const input=Math.max(-1,Math.min(1,(target.x-state.x)*1.2-velocity*.16))
      await page.mouse.move(width/2 + input*width*.14,height*.64)
      const prev=state.x, score=state.score
      state=await advance(1/30)
      velocity=(state.x-prev)*30
      if(state.score===4 && score!==4) {
        assert.equal(await page.locator('#turbo .lit').count(),4)
        await snap('carga')
      }
    }
    assert.equal(state.score,5)
    assert.ok(state.boosting)
    await page.mouse.up()
    await advance(.25)
    assert.ok(await page.locator('#turbo.active').isVisible())
    assert.equal(await page.locator('#turbo .lit').count(),5)
    await snap('turbo')
    await advance(.9)
    assert.equal(await page.locator('#turbo .lit').count(),3)
    await page.locator('#pause').tap()
    assert.ok(await page.locator('#turbo').isHidden())
    await page.locator('#resume').tap()
    state=await advance(0)
    while(state.t<13.7) state=await advance(.05)
    await snap('rampa')
    while(state.t<14.55) state=await advance(.025)
    await snap('voo')
    await advance(2)
    await snap('pergunta')
    await page.locator('.answer').first().tap()
    await page.locator('#accept').tap()
    await advance(2.35)
    await snap('pouso')
    await advance(15)
    await page.locator('#again').tap()
    assert.equal(await page.locator('#turbo b').innerText(),'0/5')
    assert.deepEqual(errors,[])
    console.log(width, reducedMotion, 'OK')
    await page.close()
  }
} finally { await browser.close() }
