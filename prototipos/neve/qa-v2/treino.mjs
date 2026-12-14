// Test real touch sequences in Chrome. Dev mode allows bounded-time probes of long waits.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dir = resolve('qa-v2', process.argv[2] ?? 'treino')
const offline = process.argv.includes('--offline')
const browser = await chromium.launch({ channel:'chrome' })
try {
  for (const [width, height] of [[390,844],[320,568]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
      reducedMotion: width === 320 ? 'reduce' : 'no-preference'})
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
    await page.goto(offline ? pathToFileURL(resolve('Altitude.html')).href : 'http://127.0.0.1:5191/')
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, offset) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: offset === undefined ? [] : [{ x:width/2+offset, y:height*.7 }],
    })
    const tap = selector => page.locator(selector).tap()
    const cue = text => page.locator('#guia[data-dica="'+text+'"]').waitFor()
    const snap = async name => {
      await page.waitForTimeout(160)
      await page.screenshot({path:resolve(dir,width+'-'+name+'.png')})
    }
    const wait = async () => {
      if (offline) return page.waitForTimeout(1000)
      const [before,after] = await page.evaluate(()=>{
        window.neve.skip(2)
        const before = window.neve.state()
        window.neve.skip(120)
        return [before,window.neve.state()]
      })
      assert.equal(before.taxa,0)
      assert.deepEqual(after,before)
    }
    await tap('#play')
    await cue('direita')
    await wait()
    await snap('direita')
    assert.ok(await page.evaluate(() => {
      const orb = document.querySelector('#skyOrb canvas').getBoundingClientRect()
      const title = document.querySelector('#guia strong').getBoundingClientRect()
      return orb.width > 40 && orb.right < title.left && orb.left > 0
    }))
    await touch('touchStart',0)
    await touch('touchMove',-65)
    await wait()
    await cue('direita')
    assert.equal(await page.locator('#count').innerText(),'0')
    await touch('touchCancel')
    await tap('#pause')
    await snap('pausa')
    await tap('#resume')
    await touch('touchStart',0)
    await touch('touchMove',60)
    await cue('soltar')
    await wait()
    await snap('soltar')
    await touch('touchCancel')
    await wait()
    await cue('soltar')
    await touch('touchStart',0)
    await touch('touchMove',59)
    await touch('touchEnd')
    await cue('coroas')
    await snap('coroas')
    await cue('esquerda')
    await wait()
    await snap('esquerda')
    await page.keyboard.down('ArrowRight')
    await wait()
    await cue('esquerda')
    await page.keyboard.up('ArrowRight')
    await page.keyboard.down('KeyA')
    await cue('boa')
    await page.keyboard.up('KeyA')
    await snap('boa')
    await tap('#pause')
    await tap('#praticar')
    await cue('direita')
    await tap('#pause')
    await tap('#skip')
    assert.ok(await page.locator('#guia').isHidden())
    await tap('#pause')
    await tap('#restart')
    assert.ok(await page.locator('#guia').isHidden())
    assert.deepEqual(errors,[])
    console.log(width, offline ? 'offline' : 'dev', 'treino OK')
    await page.close()
  }
} finally { await browser.close() }
