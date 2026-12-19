import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>console.log('error',e.message))
 const go=async path=>{await p.goto('http://localhost:4321/'+path,{waitUntil:'networkidle'})}
 const click=s=>p.locator(s).first().click()
 for(const width of [1123,390,320,1440]){
 await p.setViewportSize({width,height:930})
 await go('')
 console.log(width,await p.evaluate(()=>document.body.scrollWidth))
 await sharp(await p.screenshot()).resize(Math.min(870,width)).png().toFile('sources/home'+width+'.png')
 if(width!==390&&width!==1440)continue
 await click('[aria-label="Next slide"]')
 await click('.product-tile .wish')
 await click('.peek')
 await click('.quick .magnify')
 await p.keyboard.press('Escape')
 await click('.quick .purchase .btn')
 await p.locator('.drawer[open]').waitFor()
 await click('.drawer [aria-label="Increase quantity"]')
 await p.locator('.drawer input').fill('west10')
 await click('.drawer form button')
 await click('.drawer a[href="/checkout/"]')
 await p.waitForLoadState('networkidle')
 console.log('checkout',await p.evaluate(()=>document.body.scrollWidth))
 for(const input of await p.locator('.formbox input[required]').all())await input.fill(await input.getAttribute('type')==='email'?'sample@example.com':'Test')
 await click('.formbox button')
 await p.waitForURL('**/confirmation/')
 await p.locator('.receipt').waitFor()
 console.log(await p.locator('.receipt').innerText())
 await go('product/alfalfa/')
 await p.locator('.purchase select').selectOption('2')
 assert.equal(await p.locator('.purchase .price').innerText(),'$35.00')
 await sharp(await p.screenshot()).resize(Math.min(900,width)).png().toFile('sources/detail'+width+'.png')
 await go('product/bottles/')
 await p.locator('.option select').last().selectOption('1')
 await click('.purchase .copper')
 await p.waitForURL('**/checkout/')
 await p.locator('.cartline').waitFor()
 assert.match(await p.locator('.cartline').innerText(),/Clear/)
 await go('cart/')
 await click('.cartline button[aria-label^=Remove]')
 await p.locator('.empty').waitFor()
 await go('shop/')
 console.log('shop',await p.evaluate(()=>document.body.scrollWidth))
 await sharp(await p.screenshot()).resize(Math.min(870,width)).png().toFile('sources/shop'+width+'.png')
 if(width===1440){
 const urls=new Set()
 for(let j=0;j<11;j++){
 for(const u of await p.locator('.product-tile a.card').evaluateAll(els=>els.map(e=>e.href)))urls.add(u)
 if(j<10)await click('.pagination button:last-child')
 }
 assert.equal(urls.size,261)
 console.log('verified',urls.size)
 }
 }
}finally{await browser.close()}
