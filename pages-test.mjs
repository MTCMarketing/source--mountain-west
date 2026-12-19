import {chromium} from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const files=fs.readdirSync('dist',{recursive:true}).filter(x=>x.endsWith('.html'))
for(const f of files){
 const html=fs.readFileSync('dist/'+f,'utf8')
 assert(!/www\.mtnwestproducts\.com|\bdemo\b|WEST10/i.test(html),f)
 for(const [,href] of html.matchAll(/href="(\/[^"]*)"/g)){
 const pathname=href.split(/[?#]/)[0]
 assert(fs.existsSync('dist'+pathname),pathname)
 }
}
console.log(files.length,'pages checked')
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage()
p.on('pageerror',e=>console.log(e.message))
p.setDefaultTimeout(5000)
for(let width of [1360,375]){
 await p.setViewportSize({width,height:900})
 for(let path of ['about','events','blog','contact','shop','product/alfalfa']){
 await p.goto('http://localhost:4321/'+path+'/',{waitUntil:'domcontentloaded'})
 await p.evaluate(()=>document.fonts.ready)
 const w=await p.evaluate(()=>document.body.scrollWidth)
 if(w>width)console.log('overflow',path,w)
 if(path==='contact'){
 console.log('form valid when empty?',await p.locator('form#contact-form').evaluate(e=>e.checkValidity()))
 await p.waitForTimeout(4300)
 }
 await sharp(await p.screenshot({fullPage:path==='about'||path==='events'})).resize(Math.min(width,750)).png().toFile('sources/'+path.replace('/','-')+'-'+width+'.png')
 }
 await p.locator('.purchase select').selectOption('2')
 await p.locator('.purchase .copper').click()
 await p.waitForURL('**/checkout/')
 await p.locator('[name="customer"]').fill('Test')
 await p.locator('[name="email"]').fill('test@example.com')
 await p.locator('[name="destination"]').fill('Test')
 await p.locator('form.formbox button').click()
 assert.match(await p.locator('textarea[readonly]').inputValue(),/Alfalfa — 4 oz/)
 console.log(width,'passed')
}
}finally{await b.close()}
