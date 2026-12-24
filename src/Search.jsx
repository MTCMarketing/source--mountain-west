import {useLocal} from './local'
﻿import React,{useId,useRef,useState} from 'react'
import {Search,ArrowRight} from 'lucide-react'
import {searchProducts} from './productSearchIndex.js'
import {url,money,offer} from './commerce'
import {categories} from './data'
import details from './details.json'
import products from './products.json'

export function ProductSearch({mode='home',value,onChange,results}){
 const [text,set]=useState(''),[open,toggle]=useState(false),[active,highlight]=useState(-1)
 const input=useRef(null)
 const id=useId()
 const shop=mode==='shop',header=mode==='header'
 const q=value??text
 const hasText=!!q.trim()
 const local=useLocal()
 const matches=results??searchProducts(q,undefined,local?.items)
 const options=matches.slice(0,5)
 const visible=(open||header)&&(hasText||header)
 function update(s){
  if(onChange)onChange(s)
  else set(s)
  highlight(-1);toggle(true)
 }
 function keys(e){
  if(e.nativeEvent.isComposing)return
  if(header&&e.key==='Escape'){e.preventDefault();input.current.closest('dialog')?.close();return}
  if(e.key==='Escape'&&!header&&open){e.preventDefault();toggle(false);highlight(-1);return}
  if(['ArrowDown','ArrowUp'].includes(e.key)&&options.length&&(hasText||header)){
   e.preventDefault();toggle(true)
   const next=e.key==='ArrowDown'?(active+1)%options.length:active<=0?options.length-1:active-1
   highlight(next)
   document.getElementById(id+'-'+next)?.scrollIntoView({block:'nearest'})
  }
 }
 function submit(e){
  if(visible&&options[active]){e.preventDefault();location.href=url(options[active]);return}
  if(shop){e.preventDefault();toggle(false);input.current.blur()}
 }
 return <div className={'finder finder-'+mode} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){toggle(false);highlight(-1)}}}>
 {shop&&<label htmlFor={id+'-field'}>Search</label>}
 <form action="/shop/" role="search" onSubmit={submit}>
 <input ref={input} id={id+'-field'} type="search" autoComplete="off" name="q" maxLength={100} role="combobox" aria-expanded={visible} aria-autocomplete="list" aria-controls={visible?id:undefined} aria-activedescendant={visible&&options[active]?id+'-'+active:undefined}
 aria-label={shop?'Find a product':header?'Search products':'Search catalog'} placeholder={shop?'Search name or plant':header?'Try “arnica” or “salve”':'Search '+(local?.items.length??products.length)+' products'}
 value={q} onChange={e=>update(e.target.value)} onFocus={()=>toggle(true)} onClick={()=>toggle(true)} onKeyDown={keys}/>
 <button aria-label="Submit search"><Search/></button>
 {visible&&<div className="suggestions">
 <div className="search-note" role="status">{!hasText?'Explore products':matches.length?matches.length+' matching product'+(matches.length===1?'':'s'):'No matches'}</div>
 <div role="listbox" id={id} aria-label="Product suggestions">
 {options.map((p,i)=><a href={url(p)} role="option" key={p.slug} id={id+'-'+i} aria-selected={active===i} onMouseDown={e=>e.preventDefault()}>
 <img src={p.bottle||p.art||p.images[0]} alt=""/>
 <span>{p.name}<small>{categories[p.c]}{details[p.slug]?.latin?' · '+details[p.slug].latin:''}</small></span>
 {offer(p).price!==null&&<strong>{money(offer(p).price)}</strong>}</a>)}
 </div>
 {matches.length?<button className="see-results" onClick={()=>highlight(-1)}>{shop?'Show results':'View all results'} <ArrowRight/></button>:<p>Try a shorter name{shop?' or reset the filters':''}. <button type="button" className="under" onClick={()=>{update('');input.current.focus()}}>Clear search</button></p>}
 </div>}
 </form></div>
}


