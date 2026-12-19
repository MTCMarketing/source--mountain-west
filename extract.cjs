const fs=require('fs'),load=require('cheerio').load,l=require('./sources/list.json'),products=require('./src/products.json')
const details={}
for(const p of products){
const x=l.find(x=>x.c===p.c&&x.href===p.source&&!x.name.includes('Coming')&&(x.href!=='#'||x.name.startsWith(p.name)))
const f=x?'sources/'+x.id+'.html':'sources/audit'+p.source
if(!fs.existsSync(f)){console.log('missing',p.slug);continue}
const $=load(fs.readFileSync(f))
const clean=s=>s.replace(/[\u200b\u00ad]/g,'').replace(/\s+/g,' ').trim()
const t=clean($('main').text())
const pricing=t.split('Pricing').at(-1).split('Other')[0]
const prices=Array.from(pricing.matchAll(/\$\s*(\d+(?:\.\d+)?)/g),m=>Math.round(+m[1]*100))
const title=clean($('main h1').first().text())
const body=t.split('Pricing')[0]
const latin=[...body.matchAll(/\(([A-Z][a-z]+ [a-z][a-z.]+(?: [a-z.]+)?)\)/g)].map(m=>m[1])[0]
let sizes=Array.from(pricing.matchAll(/([124])\s*ounce\s*\$/gi),m=>m[1]+' oz')
if(p.slug.includes('cleanse-kit'))sizes=['Child','Teen','Adult']
if(p.c===4)sizes=['Individual','With spouse','With friend']
if(p.slug==='local-walk')continue // source labels the walk in ounces
if(p.slug==='capsules')sizes=['Size 0 � 100 capsules','Size 00 � 100 capsules']
if(p.slug==='cold-crush'){sizes.shift();prices.shift()}
if(p.source==='/custom-formula'){
 const st=p.slug.endsWith('-st')
 sizes=[st?'Standard fee':'Nature Fresh fee']
 prices.splice(st?0:1,1)
}
if(sizes.length!==prices.length)console.log('Check',p.slug,sizes,prices,pricing.slice(0,350))
const botanical=latin&&!/spa\.|sap\.|macrovarpon/.test(latin)?latin:null
details[p.slug]={title,sizes,prices,...(p.c===0&&botanical?{latin:botanical}:{})}
}
fs.writeFileSync('src/details.json',JSON.stringify(details,null,2))

