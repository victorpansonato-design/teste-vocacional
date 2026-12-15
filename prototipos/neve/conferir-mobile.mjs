import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync, readFileSync} from 'node:fs'

// Execute na pasta do protótipo, com o preview do app principal ativo.
mkdirSync('.cache', {recursive:true})
const b=await chromium.launch({channel:'chrome'})
const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const hash=data=>createHash('sha256').update(data).digest('hex')
const snap=async id=>page.screenshot({path:'.cache/mobile-'+id+'.png'})
try{
  const res=await page.goto(process.argv[2] ?? 'http://127.0.0.1:4175/?rota',{waitUntil:'domcontentloaded',timeout:90000})
  console.log(res.status(),await page.title())
  const tap=s=>page.locator(s).tap()
  await tap('.ir-acao[data-visivel=true]')
  await tap('[data-jogo=altitude] button')
  await tap('.escolha-hq-comecar')
  await tap('[data-avatar=lia] button')
  await snap('lia')
  const html=page.waitForResponse(r=>/Altitude-.*html/.test(r.url()),{timeout:90000})
  await tap('.escolha-hq-comecar')
  const data=await (await page.request.get((await html).url())).body()
  assert.equal(hash(data),hash(readFileSync('Altitude.html')))
  console.log('SHA256 conferido',hash(data))
  const frame=page.frameLocator('iframe[data-jogo=altitude]')
  const el=s=>frame.locator(s)
  await el('#guia[data-dica=direita]').waitFor({timeout:60000})
  await snap('guia')
  const sess=await page.context().newCDPSession(page)
  async function touch(type,x,y){
    await sess.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  }
  for(const lado of ['direita','esquerda']){
    await el('#guia[data-dica='+lado+']').waitFor()
    const pt=await el('#'+lado).boundingBox()
    await touch('touchStart',pt.x+pt.width/2,pt.y+pt.height/2)
    await page.waitForTimeout(350)
    if(lado==='direita')await el('#guia[data-dica=soltar]').waitFor()
    await touch('touchEnd')
  }
  for(let i=0;i<8;i++){
    await el('#question').waitFor({timeout:50000})
    const mission=await el('#mission').textContent()
    console.log(mission)
    assert.ok(mission.startsWith((i+1)+'/8'))
    assert.ok(await el('#accept').isDisabled())
    await el('.answer').nth(i%3).tap()
    if(i===2){
      await el('#pause').tap()
      await el('#resume').tap()
      assert.equal(await el('.answer[aria-pressed=true]').count(),1)
    }
    await el('#accept').tap()
    await el('#question').waitFor({state:'hidden'})
  }
  await el('#perfil').tap()
  await el('#resultado-neve article a').first().waitFor()
  await snap('interesses')
  await el('#resultado-neve select').selectOption('saude')
  await el('.outra-area a').first().scrollIntoViewIfNeeded()
  await snap('area')
  console.log('saúde',await el('.outra-area a').count())
  await el('#resultado-neve header button').tap()
  await el('#pieces').tap()
  await el('#backToScore').tap()
  await el('#exitGame').tap()
  await page.locator('.jogos h1').waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS')
}finally{await b.close()}
