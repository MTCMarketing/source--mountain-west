import {chromium} from 'playwright'
import sharp from 'sharp'
import {preview} from 'astro'
const server=await preview({server:{port:4356}})
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
page.setDefaultTimeout(4000)
page.on('pageerror',e=>console.log(e.message))
for(let [path,width,file] of [['',1360,'desktop'],['',390,'mobile'],['shop/simple-tinctures/',1100,'shop'],['product/calendula/',1200,'item'],['product/barberry-root/',390,'bar']]){
await page.setViewportSize({width,height:910})
await page.goto('http://localhost:4356/'+path,{waitUntil:'networkidle'})
console.log(file,await page.evaluate(()=>document.body.scrollWidth))
await sharp(await page.screenshot()).resize(width>500?720:320).png().toFile('sources/'+file+'.png')
}
await page.getByText('Add to bag').click()
await page.getByText('Prepare email').waitFor()
await page.reload({waitUntil:'networkidle'})
await page.getByLabel('Your bag').click()
await page.getByText('Prepare email').waitFor()
await page.keyboard.press('Escape')
await page.getByLabel('Search').click()
await page.getByPlaceholder('Search products').fill('alfalfa')
await page.locator('dialog a').first().click()
await page.waitForURL('**/product/alfalfa/')
console.log('passed')
for(let path of ['shop/','about/','events/','shop/formulas/','contact/','product/ashwagandha/']){
await page.goto('http://localhost:4356/'+path,{waitUntil:'networkidle'})
console.log(path,await page.evaluate(()=>document.body.scrollWidth))
}
await page.goto('http://localhost:4356/shop/',{waitUntil:'networkidle'})
await page.locator('.filters input').fill('calendula')
await page.locator('.grid').getByText('Calendula',{exact:true}).last().waitFor()
await page.locator('.filters input').fill('')
await page.getByLabel('Sort').selectOption('z')
await page.locator('.grid').getByText('Yucca Root',{exact:true}).last().waitFor()
await page.getByLabel('Filter category').selectOption('3')
await page.waitForURL('**/shop/accessories/**')
console.log('catalog passed')
}finally{await browser.close();await server.stop()}


