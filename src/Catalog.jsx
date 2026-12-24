import {useLocal} from './local'
﻿import {ProductSearch} from './Search'
import React,{useEffect,useState} from 'react'
import {searchProducts} from './productSearchIndex.js'
import {categories,paths} from './data'
import {offer} from './commerce'
import {ProductGrid} from './Store'
const perPage=24
export function Catalog({category}){
 const [filters,set]=useState({})
 useEffect(()=>{
 const sync=()=>set(Object.fromEntries(new URLSearchParams(location.search)))
 sync();window.addEventListener('popstate',sync)
 return ()=>window.removeEventListener('popstate',sync)
 },[])
 const {q='',sort=q.trim()?'relevance':undefined,min='',max='',page='1'}=filters
 function change(key,value){
 const next={...filters,[key]:value}
 if(key==='q'&&!value&&next.sort==='relevance')delete next.sort
 if(key!=='page')delete next.page
 for(const k in next)if(!next[k])delete next[k]
 history[key==='page'?'pushState':'replaceState'](null,'',location.pathname+'?'+new URLSearchParams(next))
 set(next)
 if(key==='page')document.querySelector('.catalog').scrollIntoView()
 }
 const local=useLocal()
 const displaySort=sort??(local?.items.some(p=>p.created)?'new':'a')
 const matches=searchProducts(q,undefined,local?.items).filter(p=>{
 const price=offer(p).price
 return (category===-1||category===p.c)&&(!(min||max)||(price!==null&&price>=Number(min)*100&&(!max||price<=Number(max)*100)))
 })
 if(sort==='low'||sort==='high')matches.sort((a,b)=>{
 const x=offer(a).price,y=offer(b).price
 return x===null?Number(y!==null):y===null?-1:(x-y)*(sort==='low'?1:-1)
 })
 else if(displaySort==='new')matches.sort((a,b)=>(b.created||0)-(a.created||0)||a.name.localeCompare(b.name))
 else if(displaySort!=='relevance')matches.sort((a,b)=>a.name.localeCompare(b.name)*(sort==='z'?-1:1))
 const pages=Math.ceil(matches.length/perPage)
 const current=Math.max(1,Math.min(Number.parseInt(page)||1,pages))
 const start=(current-1)*perPage
 const base=category<0?'/shop/':'/shop/'+paths[category]+'/'
 return <section className="wrap catalog">

 <div className="filters">
 <label>Category<select aria-label="Filter category" value={category} onChange={e=>{const params=new URLSearchParams(location.search);params.delete('page');location.href='/shop/'+(paths[e.target.value]?paths[e.target.value]+'/':'')+'?'+params}}><option value={-1}>All products</option>{categories.map((c,i)=><option key={c} value={i}>{c}</option>)}</select></label>
 <ProductSearch mode="shop" results={matches} value={q} onChange={v=>change('q',v)}/>
 {['min','max'].map(k=><label key={k}>{k==='min'?'Min $':'Max $'}<input type="number" min="0" step=".01" placeholder={k==='min'?'0':'Any'} value={filters[k]||''} onChange={e=>change(k,e.target.value)}/></label>)}
 <label>Sort<select aria-label="Sort" value={displaySort} onChange={e=>change('sort',e.target.value)}>{q.trim()&&<option value="relevance">Best match</option>}{local?.items.some(p=>p.created)&&<option value="new">Newest first</option>}<option value="a">Name A–Z</option><option value="z">Name Z–A</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label>
 </div>
 <div className="results"><span role="status">{matches.length?start+1+'–'+Math.min(matches.length,start+perPage)+' of ':''}{matches.length} products</span>
 <a className="under" href={base}>Reset</a></div>
 {matches.length?<ProductGrid items={matches.slice(start,start+perPage)}/>:<div className="empty"><h2>No matching products</h2><p>Try another name or adjust your price range.</p><a className="btn" href="/shop/">Clear all filters</a></div>}
 {pages>1&&<div className="pagination" role="navigation" aria-label="Product pages">
 <button disabled={current===1} onClick={()=>change('page',current-1)}>← Prev</button>
 {Array.from({length:pages},(_,i)=>i+1).filter(n=>n===1||n===pages||Math.abs(n-current)<=1).map(n=><button key={n} aria-current={current===n?'page':undefined} onClick={()=>change('page',n)}>{n}</button>)}
 <button disabled={current===pages} onClick={()=>change('page',current+1)}>Next →</button></div>}
 </section>
}

