import {useLocal} from './local'
import {ProductSearch} from './Search'
import React,{useEffect,useRef,useState} from 'react'
import {Heart,Search,ShoppingBag,Menu,X,Eye,ArrowRight,ChevronLeft,ChevronRight,ZoomIn,Star} from 'lucide-react'
import {categories,paths} from './data'
import products from './products.json'
import {url,money,offer,useData,save,read,add,notify} from './commerce'
import {Cart,Quantity} from './Cart'
export function Tools(){
 const [panel,show]=useState(''),[toast,say]=useState(''),[open,toggle]=useState(false)
 const modal=useRef(null),cart=useData('cart',[]),saved=useData('wishlist',[])
 useEffect(()=>{
 let timer
 const drawer=()=>show('Your cart')
 const flash=e=>{say(e.detail);clearTimeout(timer);timer=setTimeout(()=>say(''),2500)}
 window.addEventListener('mw-cart',drawer);window.addEventListener('mw-toast',flash)
 return ()=>{window.removeEventListener('mw-cart',drawer);window.removeEventListener('mw-toast',flash);clearTimeout(timer)}
 },[])
 useEffect(()=>{if(panel){modal.current.showModal();modal.current.querySelector('input[type=search]')?.focus()}},[panel])
 const count=cart.reduce((s,x)=>s+x.qty,0)
 return <div className="tools">
 <button aria-label="Search" onClick={()=>show('Search')}><Search/></button>
 <a aria-label="Wishlist" href="/wishlist/"><Heart/>{saved.length>0&&<sup>{saved.length}</sup>}</a>
 <button aria-label="Your cart" onClick={()=>show('Your cart')}><ShoppingBag/>{count>0&&<sup>{count}</sup>}</button>
 <button className="menu" aria-expanded={open} aria-controls="nav" aria-label="Menu" onClick={()=>{toggle(!open);document.getElementById('nav').classList.toggle('open')}}>{open?<X/>:<Menu/>}</button>
 <dialog className={panel==='Your cart'?'drawer':''} ref={modal} aria-label={panel||'Store'} onClick={e=>{if(e.target===modal.current)modal.current.close()}} onClose={()=>show('')}>
 <div className="row"><h2>{panel}</h2><button aria-label="Close" onClick={()=>modal.current.close()}><X/></button></div>
 {panel==='Search'?<ProductSearch mode="header"/>:panel&&<Cart drawer/>}
 </dialog>
 {toast&&<div role="status" className="toast">{toast}</div>}
 </div>
}
function Photo({p}){
 const mock=!p.bottle&&p.c===0&&p.art
 return <figure className="photo">
 <img loading="lazy" src={p.bottle||(mock?'/b0.webp':p.images[0])} alt={p.name}/>
 {mock&&<div className="label"><strong>Mountain West</strong><small>PRODUCTS</small><img loading="lazy" src={p.art} alt=""/><strong>{p.name}</strong><i>Made With You In Mind</i></div>}
 </figure>
}
function Price({p,size=0}){
 const o=offer(p,size)
 if(!o.original)return <div className="price">Price on request</div>
 return <div className="price">{money(o.price)} {o.sale&&<del>{money(o.original)}</del>}</div>
}
function Wish({p,saved}){
 const on=saved.includes(p.slug)
 return <button className="wish" aria-label={'Wishlist '+p.name} aria-pressed={on} onClick={()=>{
 const list=read('wishlist',[])
 save('wishlist',on?list.filter(x=>x!==p.slug):[...list,p.slug])
 notify(on?'Removed from wishlist':'Saved to wishlist')
 }}><Heart fill={on?'currentColor':'none'}/></button>
}
export function ProductGrid({items}){
 const local=useLocal()
 if(local?.changed.size)items=items.map(p=>local.changed.has(p.slug)?local.items.find(x=>x.slug===p.slug):p).filter(Boolean)
 const [selected,select]=useState(null)
 const saved=useData('wishlist',[])
 const modal=useRef(null)
 useEffect(()=>{if(selected)modal.current.showModal()},[selected])
 return <>
 <div className="grid product-grid">{items.map(p=>{
 const o=offer(p)
 return <div className="product-tile" key={p.slug}>
  <a className="card" href={url(p)} aria-label={p.name+', '+categories[p.c]}>
   <Photo p={p}/><small>{categories[p.c]}</small><span>{p.name}</span>
   <Price p={p}/>
  </a>

  <Wish p={p} saved={saved}/>
  <button className="peek" title="Quick view" aria-label={'Quick view '+p.name} onClick={()=>select(p)}><Eye/></button>
  {!o.original?<a className="btn add" href="/contact/">Request a quote</a>:<button className="btn add" disabled={!o.stock} onClick={()=>add(p)}>{o.stock?'Add to cart':'Out of stock'} <ShoppingBag/></button>}
 </div>})}</div>
 <dialog ref={modal} className="quick" aria-label="Quick view" onClose={e=>{if(e.target===modal.current)select(null)}} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
 {selected&&<div className="quick-body">
 <button className="dismiss" aria-label="Close quick view" onClick={()=>modal.current.close()}><X/></button>
 <Gallery p={selected}/>
 <div><b>{categories[selected.c]}</b><h2>{selected.name}</h2>
 <Purchase p={selected} close={()=>modal.current.close()}/>
 <a className="under" href={url(selected)}>Full product details <ArrowRight/></a>
 </div></div>}
 </dialog></>
}
export function Wishlist(){
 const products=useLocal()?.items||[]
 const saved=useData('wishlist',null)
 if(!saved)return <div className="skeleton"/>
 return saved.length?<ProductGrid items={products.filter(p=>saved.includes(p.slug))}/>:<div className="empty"><Heart/><h2>Your wishlist is empty</h2><p>Tap the heart on a product to save it here.</p><a className="btn" href="/shop/">Shop products</a></div>
}
export function Gallery({p}){
 const [i,set]=useState(0),zoom=useRef(null)
 const pictures=p.bottle||(!p.c&&p.art)?[null,...p.images]:p.images
 const view=j=>pictures[j]?<img src={pictures[j]} alt={p.name+' view '+(j+1)}/>:<Photo p={p}/>
 return <div className="gallery">{view(i)}
 <button className="magnify" aria-label="Zoom image" onClick={()=>zoom.current.showModal()}><ZoomIn/></button>
 <dialog ref={zoom} className="zoom" onClick={()=>zoom.current.close()} aria-label="Enlarged product image"><button aria-label="Close zoom"><X/></button>{view(i)}</dialog>
 {pictures.length>1&&<div className="thumbs"><button aria-label="Previous image" onClick={()=>set((i+pictures.length-1)%pictures.length)}><ChevronLeft/></button>
 {pictures.map((u,j)=><button key={j} aria-label={'View '+(j+1)} aria-pressed={i===j} onClick={()=>set(j)}>{view(j)}</button>)}
 <button aria-label="Next image" onClick={()=>set((i+1)%pictures.length)}><ChevronRight/></button></div>}</div>
}
export function Purchase({p,close}){
 const [size,set]=useState(0),[qty,count]=useState(1)
 const color=0
 const saved=useData('wishlist',[])
 const o=offer(p,size)
 if(!o.original)return <a className="btn" href="/contact/">Request a quote</a>
 return <div className="purchase">
 <Price p={p} size={size}/>

 <div className="option"><label>{p.c===4?'Admission':'Size'}<select value={size} onChange={e=>set(+e.target.value)}>{o.sizes.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>

 <Quantity value={qty} max={o.stock} onChange={count}/><Wish p={p} saved={saved}/></div>
 <div className="inline"><button className="btn" disabled={!o.stock} onClick={()=>{close?.();add(p,size,color,qty)}}>Add to cart</button>
 <button className="btn copper" disabled={!o.stock} onClick={()=>add(p,size,color,qty,true)}>Request quote</button></div>
 </div>
}
export function Reviews({p}){
 return <details><summary>Customer reviews</summary><p>No published reviews for this product yet.</p><a className="under" href={'/contact/?topic=feedback&item='+encodeURIComponent(p.name)}>Share feedback with the team →</a></details>
}

export function LocalProduct({original}){
 const local=useLocal()
 const id=original||new URLSearchParams(location.search).get('id')
 const p=local?.items.find(x=>x.slug===id)
 useEffect(()=>{
  if(!local)return
  if(original){
   const base=document.querySelector('#original-product')
   if(base)base.hidden=local.changed.has(id)
  }
  if(p)document.title=p.name+' · Mountain West Products'
 },[local,id])
 if(original&&!local?.changed.has(id))return null
 if(!local)return <div className="wrap">Loading product…</div>
 if(!p)return <section className="wrap empty"><h1>Product unavailable</h1><p>Local products are available only in the browser where you saved them.</p><a href="/shop/" className="btn">Browse products</a></section>
 return <section className="wrap">
 <div className="detail"><Gallery key={p.images[0]} p={p}/><article>
 <b>{categories[p.c]}</b><h1>{p.name}</h1><em>{p.latin}</em>
 <p style={{whiteSpace:'pre-wrap'}}>{p.description}</p>
 <Purchase key={JSON.stringify(p.prices)} p={p}/>
 <div className="row"><a href="/shop/">← All products</a><a href="/admin/">Manage products →</a></div>
 </article></div></section>
}
