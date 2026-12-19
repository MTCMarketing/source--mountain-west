import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
for(const width of [390,1360]){
const p=await b.newPage({viewport:{width,height:810}})
p.setDefaultTimeout(4000)
await p.goto('http://localhost:4321/',{waitUntil:'networkidle'})
const peek=p.getByLabel('Quick view Alfalfa')
await peek.click()
await p.getByLabel('Next image').click()
await p.keyboard.press('Escape')
await p.locator('.quick').waitFor({state:'hidden'})
await peek.click()
await p.getByText('Add to bag').click()
await p.getByRole('link',{name:'Prepare email'}).waitFor()
await p.keyboard.press('Escape')
await p.getByLabel('Search catalog').fill('arnica')
await p.getByLabel('Submit search').click()
await p.waitForLoadState('networkidle')
assert.equal(await p.locator('.product-tile').count(),2)
await p.getByLabel('Sort').selectOption('z')
await p.locator('.product-tile a').first().click()
await p.goBack({waitUntil:'networkidle'})
assert.equal(await p.getByLabel('Sort').inputValue(),'z')
assert.equal(await p.locator('.product-tile').count(),2)
console.log(width,'passed')
}
}finally{await b.close()}

