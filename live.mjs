import {chromium} from 'playwright'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
for(let width of [1360,768,320,1920]){
await page.setViewportSize({width,height:900})
await page.goto('http://localhost:4321/',{waitUntil:'networkidle'})
console.log(width,await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('.values')?.offsetHeight]))
await sharp(await page.screenshot({fullPage:true})).resize(Math.min(width,720)).png().toFile('sources/live'+width+'.png')
}
}finally{await browser.close()}
