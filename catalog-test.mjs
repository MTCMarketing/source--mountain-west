import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage()
 await page.goto('http://localhost:4321/shop/',{waitUntil:'networkidle'})
 const cards=page.locator('.grid .card')
 assert.equal(await cards.count(),261)
 for(const [term,count] of [['Hibiscus',2],['Gentian ST',1]]){
 await page.locator('.filters input').fill(term)
 await page.waitForFunction(n=>document.querySelectorAll('.grid .card').length===n,count,{timeout:3000})
 console.log(await cards.allInnerTexts())
 }
}finally{await b.close()}
