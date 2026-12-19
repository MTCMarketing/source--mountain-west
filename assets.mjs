import fs from 'node:fs'
import sharp from 'sharp'
const read=n=>JSON.parse(fs.readFileSync('sources/'+n+'.json'))
const refs=fs.readdirSync('sources').filter(x=>x.endsWith('.png')).sort()
async function crop(i,n,left,top,width,height){
 await sharp('sources/'+refs[i]).extract({left,top,width,height}).webp({quality:95}).toFile('public/'+n+'.webp')
}
await crop(5,'hero',0,68,1024,455)
await crop(5,'mark',26,9,103,51)
await crop(5,'walk',0,1132,562,297)
await crop(1,'banner',490,86,631,143)
for(let i=0;i<6;i++){
 await crop(3,'cat'+i,[26,535,1025][i%3],i<3?163:586,[485,465,485][i%3],329)
 await crop(1,'b'+[0,1,2,4,5,6][i],[10,385,752][i%3],i<3?308:837,360,461)
}
await crop(4,'b12',57,228,677,632)
for(let i=0;i<24;i++)for(let j of [0,2])await crop(j,(j?'plant':'label')+i,i%6*256+2,Math.floor(i/6)*256+2,252,252)
const list=read('list'), galleries=read('gallery'), items=[]
const used=new Set()
for(let [i,x] of list.entries()){
 if(x.c>5||x.name.includes('Coming'))continue
 let name=x.name.replace(/ (NF|ST|Web|Cul Web).*/,'').replace('Az Cypress','Arizona Cypress').replace('CA Poppy','California Poppy').replace('Lotion:Salve','Lotion & Salve').replace(/^Barberry$/,'Barberry Root').replace(/^Asparagus$/,'Asparagus Root').replace(/^Black Walnut$/,'Black Walnut Hull').replace('B&N','Brain & Nerve')
 if(/ ST /.test(x.name)&&list.some(y=>y.c===x.c&&y.name.startsWith(name+' NF')))name+=' ST'
 let slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
 if(x.c===5)slug+='-culinary'
 if(used.has(slug)){console.log('duplicate',name);slug+='-st';name+=' ST'}
 used.add(slug)
 let urls=galleries[x.id]||[]
 let white=urls.find(u=>/white/i.test(u))
 let images=[]
 for(let u of [...new Set([x.url,white,...urls.slice(4),urls[0]].filter(Boolean))]){
 let id=u.split('/')[3],src='sources/'+id+'.img',dest='/'+id+'.webp'
 if(!fs.existsSync(src)||/coming/i.test(u))continue
 if(!fs.existsSync('public'+dest))await sharp(src).rotate().resize({width:900,withoutEnlargement:true}).webp({quality:87}).toFile('public'+dest)
 images.push(dest)
 }
 let art=i<24?'/plant'+i+'.webp':white&&images.find(u=>u.includes(white.split('/')[3]))
 let bottle=[0,1,2,4,5,6,12].includes(i)?'/b'+i+'.webp':null
 if(i<24)images=['/plant'+i+'.webp','/label'+i+'.webp',...images.slice(2)]
 if(x.c===1||x.c===2)images=images.slice(0,1)
 items.push({name,slug,c:x.c,images,bottle,art:art||null,source:x.href})
}
console.log(items.length,items.filter(x=>x.art&&x.c===0).length,items.filter(x=>!x.images.length))
import {supplement} from './supplement.mjs'
const seen=new Set()
const catalog=items.filter(x=>{
 if(seen.has(x.images[0])) return false
 seen.add(x.images[0])
 if(x.source.includes('cleanse-kit')){x.name="GI - Pare O' Site Cleanse Kit"+(x.source.endsWith('-st')?' ST':'');x.slug=x.source.slice(1)}
 if(x.source.includes('expel-1')){x.name='Respiratory Expel+'+(x.source.endsWith('-st')?' ST':'');x.slug=x.source.slice(1)}
 x.name=x.name.replace('Brealker','Breaker').replace('Vitality:Libido','Vitality & Libido')
 return true
})
await supplement(catalog)
console.log(catalog.length,new Set(catalog.map(x=>x.slug)).size)
fs.writeFileSync('src/products.json',JSON.stringify(catalog,null,2))
