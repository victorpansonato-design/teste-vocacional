import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const dir=resolve('qa-v2', process.argv[2] || 'previa-local')
const inspect=process.argv.includes('--pecas')
try {
  for(const [i,id] of ['circuito','atelie','orbita'].entries()){
    const small=i===2
    const page=await browser.newPage({
      viewport:small?{width:320,height:568}:{width:390,height:844},isMobile:true,hasTouch:true,
      reducedMotion:small?'reduce':'no-preference',
    })
    page.setDefaultTimeout(12000)
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,400))}})
    await page.goto('http://127.0.0.1:5191/')
    await page.locator('#play:enabled').waitFor()
    await page.evaluate(()=>{window.neve.freeze(true);document.querySelector('#play').click();document.querySelector('#pause').click();document.querySelector('#skip').click()})
    const step=async (dt,name)=>{
      await page.evaluate(seconds=>window.neve.skip(seconds),dt)
      await page.waitForTimeout(190)
      if(name)await page.screenshot({path:resolve(dir,id+'-'+name+'.png')})
    }
    await step(13,'pergunta')
    const tap=sel=>page.locator(sel).tap()
    await tap('.answer:nth-child('+((i+1)%3+1)+')')
    await tap('.answer:nth-child('+(i+1)+')')
    await page.evaluate(()=>{const b=document.querySelector('#accept');b.click();b.click()})
    assert.equal(await page.evaluate(()=>window.neve.state().pick),i)
    await step(.16,'foto')
    await step(.24,'fita')
    assert.equal(await page.locator('#magic').isHidden(),small)
    await step(.48,'troca')
    await step(.81,'giro')
    await step(1.56,'pista')
    await step(10,'fim')
    assert.equal(await page.locator('#skin').innerText(),['Circuito solar','Ateliê neon','Órbita do saber'][i])
    if(inspect){
      await tap('#pieces')
      for(const [idx,label] of ['parceiro','prancha','item'].entries()){
        await tap('#shelf button[data-slot="'+idx+'"]')
        await page.waitForTimeout(420)
        await page.screenshot({path:resolve(dir,id+'-'+label+'.png')})
        await page.keyboard.press('ArrowRight')
      }
      await tap('#backToScore')
    }
    await tap('#again')
    await step(.2)
    assert.equal(await page.evaluate(()=>window.neve.state().pick),-1)
    assert.deepEqual(errors,[])
    console.log(id,'ok')
    await page.close()
  }
} finally { await browser.close() }
