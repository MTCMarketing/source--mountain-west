import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
for(const width of [390,1280]){
const p=await b.newPage({viewport:{width,height:840}})
p.setDefaultTimeout(4000)
await p.goto('http://localhost:4321/',{waitUntil:'networkidle'})
await p.getByRole('button',{name:'Search',exact:true}).click()
await p.locator('.finder-header input').fill('her')
for(const [name,selectors] of [['search',['h2','input','[role=option] span','strong']],['cart',['h2','.cartline a','.counter','.summary h3','.total','.muted']]]){
if(name==='cart'){
await p.keyboard.press('Escape')
await p.locator('.add').first().scrollIntoViewIfNeeded()
await p.waitForFunction(()=>!document.querySelector('.add').closest('astro-island').hasAttribute('ssr'))
await p.locator('.add').first().click()
await p.locator('.drawer .total').waitFor()
}
const d=p.locator('header dialog[open]')
for(const selector of selectors)assert.equal(await d.locator(selector).first().evaluate(e=>getComputedStyle(e).color),'rgb(32, 62, 43)')
await d.evaluate(e=>e.getAnimations().forEach(a=>a.finish()))
await d.screenshot({path:'sources/'+name+'-fixed-'+width+'.png'})
console.log(name,width,'passed')
}
}
}finally{await b.close()}

