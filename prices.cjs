const fs=require('fs'),load=require('cheerio').load,l=require('./sources/list.json')
for(let x of l.filter((x,i)=>i<4||x.c>=2&&x.c<5&&!x.name.includes('Coming')||i===170)){
let f='sources/'+x.id+'.html'
if(!fs.existsSync(f))continue
let $=load(fs.readFileSync(f))
let t=$('main').text().replace(/[\u200b\u00ad]/g,'').replace(/\s+/g,' ')
console.log(x.name,t.split('Pricing').at(-1).split('Other')[0].slice(0,240))
}
