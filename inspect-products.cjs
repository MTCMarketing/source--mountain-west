const fs=require('fs'),load=require('cheerio').load
const l=require('./sources/list.json')
for(const x of [l[0],l[4],l[109],...[1,2,3,4,5].map(c=>l.find(x=>x.c===c))]){
const $=load(fs.readFileSync('sources/'+x.id+'.html'))
console.log(x.name,$('main h1,main h2,main h3,main h4,main h5,main p,main li').map((i,e)=>$(e).text().trim().replace(/\s+/g,' ').slice(0,95)).get().filter(Boolean).slice(0,20))
}
