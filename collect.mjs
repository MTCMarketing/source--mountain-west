import {load} from 'cheerio'
import fs from 'node:fs'
const base='https://www.mtnwestproducts.com'
async function get(path,file){
 if(fs.existsSync(file))return
 for(let i=0;i<3;i++)try{
 let r=await fetch(new URL(path,base),{signal:AbortSignal.timeout(20000)})
 if(r.ok){fs.writeFileSync(file,Buffer.from(await r.arrayBuffer()));return}
 }catch{}
 console.log('failed',path)
}
async function batch(items,fn){let queue=items.slice();await Promise.all(Array.from({length:5},async()=>{while(queue.length)await fn(queue.shift())}))}
let pages='simples-a-b simples-c simples-d-f simples-g-l simples-m-p simples-q-s simples-t-z formulas-blood-gi formulas-gland-resp formulas-skin-urinary lotion-salves accessories learning-products culinary-extracts about-us events order-page questions'.split(' ')
await batch(pages,p=>get('/'+p,'sources/'+p+'.html'))
const list=[]
for(let [i,p] of pages.entries()){
 let $=load(fs.readFileSync('sources/'+p+'.html'))
 $('main img').each((_,el)=>{
 let url=$(el).attr('src'),href=$(el).closest('a').attr('href')
 if(!url?.startsWith('/web/image/'))return
 let id=url.split('/')[3],name=decodeURIComponent(url.split('/').pop())
 list.push({p,id,name,href,url,c:i<7?0:i<10?1:i-8})
 })
}
fs.writeFileSync('sources/list.json',JSON.stringify(list,null,2))
await batch(list,x=>get(x.url,'sources/'+x.id+'.img'))
await batch(list.filter(x=>/^\/[\w-]+$/.test(x.href)),x=>get(x.href,'sources/'+x.id+'.html'))
let gallery={}
await batch(list.filter(x=>x.c<6&&!x.name.includes('Coming')&&x.href!='#'),async x=>{
let file='sources/'+x.id+'.html'
if(!fs.existsSync(file))await get(x.href,file)
if(!fs.existsSync(file))return
let $=load(fs.readFileSync(file))
gallery[x.id]=[...new Set($('main img').map((_,e)=>$(e).attr('src')).get().filter(u=>u.startsWith('/web/image/')&&!u.includes('Coming')))]
})
fs.writeFileSync('sources/gallery.json',JSON.stringify(gallery))
await batch([...new Set(Object.values(gallery).flat())],u=>get(u,'sources/'+u.split('/')[3]+'.img'))
for(const page of ['home','learning-page','contactus','about-our-store','your-journey']){
 let f='sources/'+page+'.html'
 await get('/'+page,f)
 if(fs.existsSync(f)){
 let $=load(fs.readFileSync(f))
 await batch($('img').map((_,e)=>$(e).attr('src')).get().filter(u=>u.startsWith('/web/image/')),u=>get(u,'sources/'+u.split('/')[3]+'.img'))
 }
}
