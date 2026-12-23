import {createServer} from 'node:http'
import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {build} from 'vite'
import sharp from 'sharp'
import products from '../src/products.json' with {type:'json'}
import details from '../src/details.json' with {type:'json'}
import {categories} from '../src/data.js'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const port=Number(process.env.ADMIN_PORT||4322)
const storage=process.env.ADMIN_TEST==='1'?'.inventory/test-'+randomUUID():'.inventory'
mkdirSync(storage,{recursive:true})
await build({root:'admin',configFile:false,publicDir:false,build:{outDir:'../.admin-build',emptyOutDir:true}})
const db=new DatabaseSync(storage+'/catalog.db')
db.exec('CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL)')
const get=db.prepare('SELECT data FROM records WHERE id=?')
const insert=db.prepare('INSERT OR IGNORE INTO records VALUES (?,?,1)')
const update=db.prepare('UPDATE records SET data=?, version=version+1 WHERE id=? AND version=?')
const assets=new Set()
db.exec('BEGIN')
for(const p of products){
 const d=details[p.slug]
 const photos=[...new Set([p.bottle,p.art,...p.images].filter(Boolean))]
 photos.forEach(x=>assets.add(x))
 const record={id:p.slug,name:p.name,category:categories[p.c],type:p.c===4?'Service':'Consumable',
 sold:true,purchased:true,price:d?.prices[0]/100||'',reference:'',barcode:'',quantity:'',cost:'',
 unit:d?.sizes[0]||'Units',company:'Mountain West Products',latin:d?.latin||'',image:photos[0],photos,
 variants:d?.sizes.map((size,i)=>({size,price:d.prices[i]/100}))||[],version:1,history:[]}
 insert.run(p.slug,JSON.stringify(record))
}
db.exec('COMMIT')
const check=(ok,message)=>{if(!ok)throw new Error(message)}
const flags=['purchased','sold','recurring','rented','favorite','archived']
const numeric=['price','cost','quantity','weight','volume','tax']
const fields=['name','type','category','unit','company','latin','reference','barcode','notes','description','vendor','billing','location','income','expense','purchaseNotes','tracking','lead',...numeric]
function price(value){
 check(value!==''&&Number.isFinite(+value)&&+value>=0&&+value<1e10,'Enter a valid positive amount or zero.')
 return Math.round(+value*100)/100
}
async function save(input){
 const old=input.id?JSON.parse(get.get(input.id)?.data||'null'):null
 check(!input.id||old,'Product not found.')
 const record={id:old?.id||randomUUID(),version:(old?.version||0)+1,photos:old?.photos||[]}
 for(const field of fields){
  const value=String(input[field]??'').trim()
  check(value.length<=4000,'A field exceeds 4,000 characters.')
  record[field]=numeric.includes(field)&&value!==''?price(value):value
 }
 for(const key of flags)record[key]=!!input[key]
 check(record.name&&record.name.length<=150,'Enter a product name up to 150 characters.')
 check(categories.includes(record.category),'Choose a category.')
 check(Array.isArray(input.variants)&&input.variants.length<=100,'Invalid variants.')
 record.variants=input.variants.map(x=>{
  check(typeof x.size==='string'&&x.size.trim()&&x.size.length<100,'Give each variant a size.')
  return {size:x.size.trim(),price:price(x.price)}
 })
 if(record.variants.length){
  record.price=record.variants[0].price
  record.unit=record.variants[0].size
 }
 let image=input.image||''
 if(image.startsWith('data:image/')){
  const data=Buffer.from(image.split(',')[1]||'','base64')
  check(data.length<=5*1024*1024,'Choose an image under 5 MB.')
  const photo=sharp(data,{limitInputPixels:32000000})
  check(['jpeg','png','webp'].includes((await photo.metadata()).format),'Use PNG, JPEG or WebP.')
  image='/uploads/'+randomUUID()+'.webp'
  writeFileSync(storage+image.slice(8),await photo.rotate().resize({width:1800,height:1800,fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer())
  record.photos=[image,...record.photos]
 }
 check(!image||record.photos.includes(image),'Choose an image from this product.')
 record.image=image
 const event=old?'Updated '+fields.concat(flags,'image','variants').filter(k=>JSON.stringify(old[k]??(flags.includes(k)?false:''))!==JSON.stringify(record[k])).join(', '):'Created product'
 record.history=[{date:new Date().toISOString(),text:event==='Updated '?'Saved product':event},...(old?.history||[])].slice(0,30)
 const json=JSON.stringify(record)
 const result=old?update.run(json,record.id,input.version):insert.run(record.id,json)
 check(result.changes,'This product changed in another tab. Reload before editing.')
 return record
}
const types={js:'text/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp',html:'text/html'}
const server=createServer(async(req,res)=>{
 const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
 const host=req.headers.host
 if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))return send(403,{error:'Local access only'})
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 const path=req.url.split('?')[0]
 try{
  if(req.method==='GET'&&path==='/api/products')return send(200,db.prepare('SELECT data FROM records ORDER BY rowid').all().map(r=>JSON.parse(r.data)))
  if(req.method==='POST'&&path==='/api/products'){
   if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,{error:'Invalid origin or request type.'})
   let body=''
   req.setEncoding('utf8')
   for await(const part of req){body+=part;if(body.length>7500000)return send(413,{error:'Image is too large.'})}
   return send(200,await save(JSON.parse(body)))
  }
  let file
  if(['/', '/admin','/admin/'].includes(path))file='.admin-build/index.html'
  if(/^\/assets\/[\w.-]+$/.test(path))file='.admin-build'+path
  if(assets.has(path))file='public'+path
  if(/^\/uploads\/[a-f0-9-]+\.webp$/.test(path))file=storage+path.slice(8)
  if(!file||!existsSync(file)||req.method!=='GET')return send(404,{error:'Not found'})
  res.writeHead(200,{'Content-Type':types[file.split('.').pop()]||'application/octet-stream','Cache-Control':'no-cache'})
  res.end(readFileSync(file))
 }catch(e){send(400,{error:e.message})}
})
server.listen(port,'127.0.0.1',()=>console.log('Inventory ready at http://127.0.0.1:'+port+'/admin/'))
