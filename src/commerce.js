import {lookup,useLocal} from './local'
import details from './details.json'
import {useState,useEffect} from 'react'
import products from './products.json'
export const url=p=>p.local?'/product/local/?id='+encodeURIComponent(p.slug):'/product/'+p.slug+'/'
export const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100)
export const ids=new Map(products.map((p,i)=>[p.slug,i]))
export const find=slug=>lookup(slug)??products[ids.get(slug)]
export function offer(p,size=0){
 const i=ids.get(p.slug)
 const data=p.local?p:details[p.slug]
 const sizes=data?.sizes||[]
 const original=data?.prices[size]??null
 return {sizes,colors:[],original,price:original,stock:original?999:0}
}
export function read(key,fallback){
 try{return JSON.parse(localStorage.getItem('mw-'+key))??fallback}catch{return fallback}
}
export function save(key,value){
 localStorage.setItem('mw-'+key,JSON.stringify(value))
 window.dispatchEvent(new Event('mw-change'))
}
export function useData(key,initial){
 const local=useLocal()
 const [value,set]=useState(initial)
 useEffect(()=>{
  const sync=()=>set(read(key,initial))
  sync()
  window.addEventListener('mw-change',sync)
  window.addEventListener('storage',sync)
  return ()=>{window.removeEventListener('mw-change',sync);window.removeEventListener('storage',sync)}
 },[key])
 if(key==="cart")return local?value?.filter(x=>local.items.some(p=>p.slug===x.slug&&offer(p,x.size).stock)):initial
 return value
}
export function notify(message){window.dispatchEvent(new CustomEvent('mw-toast',{detail:message}))}
export function add(p,size=0,color=0,qty=1,buy=false){
 const id=[p.slug,size,color].join(':')
 const cart=read('cart',[])
 const old=cart.find(x=>x.id===id)
 const stock=offer(p).stock
 if(!stock)return
 const count=(old?.qty||0)+qty
 if(old)old.qty=Math.min(stock,count)
 else cart.push({id,slug:p.slug,size,color,qty:Math.min(stock,count)})
 save('cart',cart)
 if(buy){location.href='/checkout/';return}
 notify(count>stock?'Maximum quantity per request reached':p.name+' added to cart')
 window.dispatchEvent(new Event('mw-cart'))
}
export function totals(cart){
 const subtotal=cart.reduce((n,x)=>n+x.qty*offer(find(x.slug),x.size).price,0)
 return {subtotal}
}
