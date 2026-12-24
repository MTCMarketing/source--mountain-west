import Dexie,{liveQuery} from 'dexie'
import {useSyncExternalStore} from 'react'
import products from './products.json'
import details from './details.json'
import {categories} from './data'

const db=new Dexie('mountain-west-inventory')
db.version(1).stores({records:'id'})
function imported(p){
 const d=details[p.slug]
 const photos=[...new Set([p.bottle,p.art,...p.images].filter(Boolean))]
 return {id:p.slug,name:p.name,category:categories[p.c],type:p.c===4?'Service':'Consumable',
 sold:true,purchased:true,price:d?.prices[0]/100||'',quantity:'',unit:d?.sizes[0]||'Units',
 company:'Mountain West Products',latin:d?.latin||'',image:photos[0]||'',photos,
 variants:d?.sizes.map((size,i)=>({size,price:d.prices[i]/100}))||[],version:0,history:[]}
}
export async function inventory(item){
 if(!item){
  const rows=await db.records.toArray()
  const all=new Map(products.map(p=>[p.slug,imported(p)]))
  rows.forEach(r=>all.set(r.id,r))
  return [...all.values()].sort((a,b)=>(b.created||0)-(a.created||0))
 }
 const name=item.name.trim()
 if(!name)throw Error('Please enter a product name.')
 const id=item.id||crypto.randomUUID()
 const price=value=>{
  if(value==='')return ''
  if(!Number.isFinite(+value)||+value<0)throw Error('Enter a valid price.')
  return Math.round(+value*100)/100
 }
 const variants=item.variants.map(v=>({...v,price:price(v.price)}))
 const record={...item,name,id,variants,price:price(variants[0]?.price??item.price),
  created:item.id?item.created:Date.now(),version:(item.version||0)+1,
  history:[{date:new Date().toISOString(),text:item.id?'Product updated':'Product created'},...item.history].slice(0,30)}
 await db.transaction('rw',db.records,async()=>{
  const old=await db.records.get(id)
  if((old?.version||0)!==(item.version||0))throw Error('This product changed in another tab. Reload before editing.')
  await db.records.put(record)
 })
 return record
}
function toProduct(r){
 const variants=r.variants.length?r.variants:[{size:r.unit==='Units'?'Standard':r.unit,price:r.price}]
 return {slug:r.id,name:r.name,c:categories.indexOf(r.category),local:true,description:r.description,
  images:[r.image||'/b0.webp'],latin:r.latin,created:r.created,
  sizes:variants.map(v=>v.size),prices:variants.map(v=>v.price===''?null:Math.round(v.price*100))}
}
let snapshot=null,subscription
const listeners=new Set()
function publish(rows){
 const changed=new Map(rows.map(r=>[r.id,r]))
 const updated=rows.filter(r=>r.sold&&!r.archived).map(toProduct).sort((a,b)=>(b.created||0)-(a.created||0))
 snapshot={changed,items:[...updated,...products.filter(p=>!changed.has(p.slug))]}
 listeners.forEach(fn=>fn())
}
function subscribe(fn){
 listeners.add(fn)
 subscription??=liveQuery(()=>db.records.toArray()).subscribe({next:publish,error:()=>publish([])})
 return ()=>listeners.delete(fn)
}
export function useLocal(){
 return useSyncExternalStore(subscribe,()=>snapshot,()=>null)
}
export const lookup=slug=>snapshot?.items.find(p=>p.slug===slug)
