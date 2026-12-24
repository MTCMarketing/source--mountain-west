import {Pencil,Leaf,FlaskConical,Droplets,Wrench,BookOpen,Utensils,Tag,History,ArrowUpDown,ChevronDown} from 'lucide-react'
import '@fontsource-variable/fraunces'
import React,{useState,useEffect,useRef} from 'react'
import {inventory as api} from '../src/local'
import {Grid3X3,Search,Star,ChevronLeft,ChevronRight,LayoutGrid,List,Filter,Layers,Plus,X,Share2,ImagePlus,Download,Copy,Upload,Package,Check,Clock,Archive,Printer,Mountain,Boxes,Camera,Trash2,Sparkles,Table2} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import {categories} from '../src/data'
import Share from './Share'
import './style.css'
import './classic.css'

const tabs=['General Information','Attributes & Variants','Sales','Purchase','Inventory','Accounting']
const money=n=>n===''?'On request':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n)
const blank=()=>({name:'',category:categories[0],type:'Consumable',billing:'Ordered quantities',unit:'Units',company:'Mountain West Products',variants:[],sold:true,purchased:true,quantity:'',photos:[],history:[],image:'',price:''})
const pageSize=24
function Photo({item}){
 return item.image?<img className="photo" src={item.image} alt={item.name}/>:<span className="placeholder"><ImagePlus/></span>
}
function Favorite({item,click}){
 return <button className="star" title={item.favorite?"Remove favorite":"Add favorite"} aria-label={'Favorite '+(item.name||'product')} aria-pressed={!!item.favorite} onClick={click}><Star fill={item.favorite?'currentColor':'none'}/></button>
}
const shortcuts=[
 ['Active','All products',Boxes],['Saved','Favorites',Star],['Changed','Recently edited',History],['Archived','Archived',Archive],
 ...categories.map((c,i)=>[c,c,[Leaf,FlaskConical,Droplets,Wrench,BookOpen,Utensils][i]]),
 ['No price','Missing price',Tag],['No image','Missing photo',ImagePlus]
]
function inSection(p,key){
 if(key==='Archived')return p.archived
 if(p.archived)return false
 switch(key){
 case 'Active':return true
 case 'Saved':return p.favorite
 case 'Changed':return p.history.length>0
 case 'No price':return p.price===''
 case 'No image':return !p.image
 case 'Can be sold':return p.sold
 case 'Can be purchased':return p.purchased
 default:return p.category===key
 }
}
function Sidebar({all,current,onPick}){
 return <nav className="rail" aria-label="Browse inventory">
 {shortcuts.map(([id,label,Icon],i)=><React.Fragment key={id}>
 {[0,4,10].includes(i)&&<h4>{i===0?'Inventory':i===4?'Categories':'Needs attention'}</h4>}
 <button aria-current={current===id?'page':undefined} onClick={()=>onPick(id)}><Icon/><span>{label}</span><small>{all.filter(p=>inSection(p,id)).length}</small></button>
 </React.Fragment>)}
 </nav>
}
export default function App(){
 const [modern,theme]=useState(localStorage.mwMode!=='classic')
 const [all,setAll]=useState(null),[draft,setDraft]=useState(null),[editing,edit]=useState(false)
 const [q,query]=useState(''),[filter,select]=useState('Active'),[group,groupBy]=useState('None'),[stars,favorites]=useState(false)
 const [list,view]=useState(false),[page,turn]=useState(0),[menu,popup]=useState('')
 const [tab,showTab]=useState(tabs[0]),[sharing,share]=useState(null),[message,tell]=useState(''),[busy,wait]=useState(false)
 const timer=useRef(),search=useRef()
 function notice(text){tell(text);clearTimeout(timer.current);timer.current=setTimeout(()=>tell(''),3500)}
 useEffect(()=>{api().then(setAll).catch(e=>tell(e.message))},[])
 useEffect(()=>{
 const close=e=>{if(!e.target.closest('.dropdown'))popup('')}
 const key=e=>{if(e.key==='Escape')popup('')
 if(e.key==='/'&&search.current&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&!e.target.closest('input,select,textarea')){
  e.preventDefault();search.current.focus()
 }}
 document.addEventListener('click',close);document.addEventListener('keydown',key)
 return ()=>{document.removeEventListener('click',close);document.removeEventListener('keydown',key)}
 },[])
 const saved=draft&&all?.find(p=>p.id===draft.id)
 const dirty=editing&&JSON.stringify(draft)!==JSON.stringify(saved||blank())
 useEffect(()=>{
 if(!dirty)return
 const warn=e=>{e.preventDefault();e.returnValue=''}
 window.addEventListener('beforeunload',warn)
 return ()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 function open(item,isEdit=false){
 if(dirty&&!confirm('Discard unsaved changes?'))return
 setDraft(item);edit(isEdit);showTab(tabs[0]);window.scrollTo(0,0)
 }
 async function persist(item,stay=true){
 if(busy)return
 wait(true)
 try{
 const result=await api(item)
 setAll(prev=>item.id?prev.map(p=>p.id===result.id?result:p):[result,...prev])
 if(stay){setDraft(result);edit(false);notice('Product saved')}
 if(!item.id){query('');select('Active');favorites(false);turn(0)}
 }catch(e){notice(e.name==='QuotaExceededError'?'Browser storage is full. Try a smaller image.':e.message)}finally{wait(false)}
 }
 function patch(data){setDraft(prev=>({...prev,...data}))}
 const [order,sort]=useState('Default')
 const active=stars&&filter==='Active'?'Saved':filter
 function pick(k){
  select(k==='Saved'?'Active':k);favorites(k==='Saved');turn(0);query('');groupBy('None');sort(k==='Changed'?'Recently edited':'Default')
 }
 const matches=(all||[]).filter(p=>inSection(p,filter)&&(!stars||p.favorite)&&
 q.trim().toLowerCase().split(/\s+/).every(term=>[p.name,p.category,p.reference,p.barcode,p.latin].join(' ').toLowerCase().includes(term)))
 if(order!=='Default')matches.sort((a,b)=>{
  if(order==='Recently edited')return (b.history[0]?.date||'').localeCompare(a.history[0]?.date||'')
  if(order==='Name A–Z')return a.name.localeCompare(b.name)
  if(a.price===''||b.price==='')return Number(a.price==='')-Number(b.price==='')
  return (a.price-b.price)*(order==='Price ↑'?1:-1)
 })
 const groupKey=group==='Product Category'?'category':'type'
 if(group!=='None')matches.sort((a,b)=>a[groupKey].localeCompare(b[groupKey]))
 const current=Math.min(page,Math.max(0,Math.ceil(matches.length/pageSize)-1))
 const subset=matches.slice(current*pageSize,(current+1)*pageSize)
 const groups=group==='None'?{'':subset}:Object.groupBy(subset,p=>p[groupKey])
 const index=draft?matches.findIndex(p=>p.id===draft.id):-1
 const step=dir=>draft?open(matches[index+dir]):(turn(current+dir),window.scrollTo(0,0))
 function dropdown(label,Icon,values,value,set){
 return <div className="dropdown"><button className={value!==values[0]?'selected':''} onClick={()=>popup(menu===label?'':label)} aria-expanded={menu===label}><Icon/>{value===values[0]?label:value}</button>
 {menu===label&&<div className="choices">{values.map(v=><button key={v} onClick={()=>{set(v);turn(0);popup('')}}>{v}{v===value&&<Check/>}</button>)}</div>}</div>
 }
 return <div className={modern?'app modern':'app classic'}>
 <header><button className="brand" onClick={()=>open(null)}>{modern?<Boxes/>:<Grid3X3/>} Inventory</button>
 {!modern&&<><button className="od-nav" onClick={()=>{if(!dirty){open(null);pick('Active');view(false)}else open(null)}}>Overview</button>
 <div className="dropdown od-nav"><button aria-expanded={menu==='ops'} onClick={()=>popup(menu==='ops'?'':'ops')}>Operations</button>
 {menu==='ops'&&<div className="choices">{['New product','Recently edited','Archived'].map((name,i)=><button key={name} disabled={dirty} onClick={()=>{popup('');if(i===0)open(blank(),true);else{open(null);pick(i===1?'Changed':'Archived')}}}>{name}</button>)}</div>}</div></>}
 <button className="active" onClick={()=>{open(null);if(!draft)pick("Active")}}>Products</button>
 {!modern&&<>{[['Reporting',['By category','By product type','Missing prices']],['Configuration',['Grid view','List view','Our Mode']]].map(([title,options])=><div className="dropdown od-nav" key={title}>
 <button aria-expanded={menu===title} onClick={()=>popup(menu===title?'':title)}>{title}</button>
 {menu===title&&<div className="choices">{options.map((name,i)=><button key={name} disabled={dirty} onClick={()=>{
 popup('');open(null)
 if(title==='Reporting'){pick(i===2?'No price':'Active');view(true);if(i<2)groupBy(i?'Product Type':'Product Category')}
 else if(i<2)view(i===1)
 else{theme(true);localStorage.mwMode='modern'}
 }}>{name}</button>)}</div>}</div>)}</>}
 <div className="switch" role="group" aria-label="Appearance">{[false,true].map(m=><button key={String(m)} aria-pressed={modern===m} onClick={()=>{theme(m);localStorage.mwMode=m?'modern':'classic'}}>{m?<Sparkles/>:<Table2/>}{m?'Our Mode':'Odoo Mode'}</button>)}</div>
 <span className="company"><Mountain/> Mountain West Products</span><span className="avatar">MW</span></header>
 <div className={modern&&!draft?'inventory-shell':''}>
 {modern&&!draft&&<Sidebar all={all||[]} current={active} onPick={pick}/>}
 <div className="content">
 <section className={draft?"control editing":"control"}>
 <div className="left">
 <h1>{draft?<><button onClick={()=>open(null)}>Products</button> / {saved?.name||'New'}</>:modern&&active!=='Active'?(shortcuts.find(x=>x[0]===active)?.[1]||active):'Products'}{!draft&&all&&<small>{matches.length}</small>}</h1>
 <div className="row">{!draft?<button className="primary" disabled={!all} onClick={()=>open(blank(),true)}><Plus/>{modern?'New product':'Create'}</button>:editing?<><button disabled={busy} key="save" className="primary" form="record" type="submit">{busy?'Saving…':'Save'}</button><button disabled={busy} onClick={()=>{setDraft(saved||null);edit(false)}}>Discard</button></>:<><button key="edit" type="button" className="primary" onClick={()=>edit(true)}>Edit</button><button onClick={()=>open(blank(),true)}>Create</button></>}</div>
 </div>
 <div className="right">
 {!draft&&<><div className="search">{modern?<Search/>:<span><Filter/>Products<button aria-label="Reset filters" onClick={()=>pick('Active')}><X/></button></span>}<input ref={search} aria-label="Search products" value={q} placeholder={modern?'Search products, references or barcodes':'Search…'} onChange={e=>{query(e.target.value);turn(0)}}/>{q?<button aria-label="Clear search" onClick={()=>{query('');turn(0)}}><X/></button>:modern?<kbd>/</kbd>:<Search/>}</div>
 <div className="row filters">{dropdown('Filters',Filter,['Active','Archived','Can be sold','Can be purchased','Changed','No price','No image',...categories],filter,select)}
 {dropdown('Group By',Layers,['None','Product Category','Product Type'],group,groupBy)}
 <button aria-pressed={stars} className={stars?'selected':''} onClick={()=>{favorites(!stars);turn(0)}}><Star/>Favorites</button>
 {modern&&<label className="sort"><ArrowUpDown/><select aria-label="Sort products" value={order} onChange={e=>{sort(e.target.value);turn(0)}}>{['Default','Name A–Z','Price ↑','Price ↓','Recently edited'].map(k=><option value={k} key={k}>{k==='Default'?'Sort':k}</option>)}</select></label>}
 </div></>}
 {(!draft||index>=0)&&<div className="row pager"><span>{draft?index+1:matches.length?(current*pageSize+1)+'–'+(current*pageSize+subset.length):0} / {matches.length}</span>
 <button aria-label="Previous" disabled={draft?index<=0:!current} onClick={()=>step(-1)}><ChevronLeft/></button><button aria-label="Next" disabled={draft?index+1>=matches.length:(current+1)*pageSize>=matches.length} onClick={()=>step(1)}><ChevronRight/></button>
 {!draft&&<><button aria-label="Grid view" aria-pressed={!list} onClick={()=>view(false)}><LayoutGrid/></button><button aria-label="List view" aria-pressed={list} onClick={()=>view(true)}><List/></button></>}</div>}
 </div></section>
 {!draft?<main>
 {!all?<p>Loading inventory…</p>:!matches.length?<div className="empty"><Package/><h2>No products found</h2><button onClick={()=>{query('');turn(0);select('Active');favorites(false)}}>Clear search and filters</button></div>:
 Object.entries(groups).map(([name,items])=><section key={name}>{name&&<h3>{name}</h3>}
 <div className={list?'cards table':'cards'}>{items.map(p=><article key={p.id}>
 <button className="card" onClick={()=>open(p)}><Photo item={p}/><div>
 <strong>{p.name}</strong>{modern||list?<small>{p.reference?'['+p.reference+'] ':''}{p.category}</small>:<>{p.reference&&<small>[{p.reference}]</small>}{p.variants.length>1&&<small>{p.variants.length} Variants</small>}</>}
 <span className="price">{!modern&&'Price: '}<b>{money(p.price)}</b>{modern&&p.unit&&p.price!==''&&p.unit!=='Units'&&<em> / {p.unit}</em>}</span>
 {(modern||list||p.archived||p.quantity!=='')&&<small className="availability">{p.archived?'Archived':p.quantity!==''?'On hand: '+p.quantity+' '+p.unit:p.variants.length>1?p.variants.length+' variants':p.type}</small>}
 </div></button>
 {modern&&<button className="edit-now" aria-label={'Edit '+p.name} onClick={()=>open(p,true)}><Pencil/>Edit</button>}
 <Favorite item={p} click={()=>persist({...p,favorite:!p.favorite},false)}/>
 {p.image&&<button title="Share image" className="share" aria-label={'Share '+p.name} onClick={()=>share(p)}><Share2/>{modern&&<span>Share</span>}</button>}
 </article>)}</div></section>)}
 </main>:<Editor key={draft.id||"new"} {...{draft,modern,edit,editing,patch,tab,showTab,share,notice,persist,busy}}/>}
 </div></div>
 {sharing&&<Share item={sharing} close={()=>share(null)}/>}
 {message&&<div role="status" className="toast">{message}</div>}
 </div>
}

function Editor({draft:p,modern,edit,editing,patch,tab,showTab,share,notice,persist,busy}){
 const input=useRef()
 const [advanced,expand]=useState(false)
 const [reading,readPhoto]=useState(false)
 function field(label,key,kind='text',options){
 const props={value:p[key]??'',disabled:!editing,onChange:e=>{
 const value=e.target.value
 const updates={[key]:value}
 if(p.variants.length&&(key==='price'||key==='unit'))updates.variants=p.variants.map((v,i)=>i?v:{...v,[key==='unit'?'size':'price']:value})
 patch(updates)
 }}
 return <label className={'field '+kind}><span>{label}</span>
 {options?<select {...props}>{options.map(x=><option key={x}>{x}</option>)}</select>:kind==='area'?<textarea rows="4" {...props}/>:<input type={kind} min={kind==='number'?0:undefined} step="0.01" {...props}/>}</label>
 }
 async function file(e){
 const photo=e.target.files[0];e.target.value=''
 if(!photo)return
 if(!['image/png','image/jpeg','image/webp'].includes(photo.type)||photo.size>25*1024*1024)return notice('Choose a PNG, JPEG or WebP under 25 MB.')
 readPhoto(true)
 try{
  const bitmap=await createImageBitmap(photo)
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(bitmap.width*scale))
  canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
  bitmap.close()
  patch({image:canvas.toDataURL('image/webp',.92)})
 }catch{notice('Could not read that photo. Try another image.')}
 finally{readPhoto(false)}
 }
 function variants(rows){patch({variants:rows,...rows.length&&{price:rows[0].price,unit:rows[0].size}})}
 function submit(e){
 e.preventDefault()
 if(reading)return notice('Please wait for your photo.')
 if(p.variants.some(v=>!v.size.trim()||v.price==='')){showTab(tabs[1]);return notice('Fill in all variant sizes and prices.')}
 persist({...p,simple:modern&&!advanced&&(!p.id||!!p.simple)})
 }
 if(modern&&editing&&(!p.id||p.simple)&&!advanced)return <form id="record" className="simple-create" onSubmit={submit}>
 <div>
 <input hidden type="file" accept="image/png,image/jpeg,image/webp" aria-label="Product image" ref={input} onChange={file}/>
 <button className="choose-photo" type="button" disabled={reading} onClick={()=>input.current.click()}>
 {p.image&&<img src={p.image} alt=""/>}<Camera/>{reading?'Preparing photo…':p.image?'Change photo':'Add photo'}</button>
 <p>Saved only in this browser on this device.</p>
 </div>
 <div>
 <label>Product name<input autoFocus id="name" required maxLength={150} placeholder="e.g. Wild Rose" value={p.name} onChange={e=>patch({name:e.target.value})}/></label>
 {field('Price ($)','price','number')}
 {field('Category','category','text',categories)}
 {field('Description','description','area')}
 <button className="primary" disabled={busy||reading}>{p.id?'Save changes':'Save product'}</button>
 <button type="button" disabled={reading} onClick={()=>expand(true)}>More options</button>
 </div></form>
 return <>
 <div className="actions row">
 {!editing&&p.sold&&!p.archived&&<button className="primary" onClick={()=>location.assign('/product/local/?id='+encodeURIComponent(p.id))}>View product</button>}
 <button onClick={()=>window.print()}><Printer/>{modern?'Print label':'Print Labels'}</button>
 <button onClick={()=>{if(!modern)edit(true);showTab('Inventory')}}><Boxes/>{modern?'Inventory':'Update Quantity'}</button>
 {!modern&&<button onClick={()=>{edit(true);showTab('Purchase')}}>Purchase</button>}
 <button disabled={!p.image} onClick={()=>share(p)}><Share2/>Share image</button>
 {p.id&&!editing&&<button disabled={busy} onClick={()=>persist({...p,archived:!p.archived})}><Archive/>{p.archived?'Restore':'Archive'}</button>}
 </div>
 <div className="workspace">
 <form id="record" onSubmit={submit}><div className="stats">
 {!modern&&<button type="button" onClick={()=>showTab('Attributes & Variants')}><List/><span><b>{p.variants.length}</b>Extra Prices</span></button>}
 {[[Package,p.variants.length||1,'Variants',1],[Boxes,p.quantity===''?'—':p.quantity,'On hand',4],[Mountain,money(p.price),'Sales price',0]].map(([Icon,value,title,i])=><button type="button" key={title} onClick={()=>showTab(tabs[i])}><Icon/><span><b>{value}</b>{title}</span></button>)}
 {!modern&&<>{[[Archive,'Purchase'],[Tag,'Sales'],[Table2,'Accounting']].map(([Icon,title])=><button key={title} type="button" onClick={()=>showTab(title)}><Icon/>{title}</button>)}</>}
 </div>
 <div className="sheet">
 <div className="identity">
 <div><label htmlFor="name">Product Name</label>
 <div className="name row"><button type="button" disabled={!editing} className="star" aria-label="Favorite" aria-pressed={!!p.favorite} onClick={()=>patch({favorite:!p.favorite})}><Star fill={p.favorite?'currentColor':'none'}/></button>
 <input id="name" placeholder="e.g. Alfalfa" required maxLength={150} disabled={!editing} value={p.name} onChange={e=>patch({name:e.target.value})}/></div>
 <div className="checks">{[['sold','Can be Sold'],['purchased','Can be Purchased'],['recurring','Recurring'],['rented','Can be Rented']].map(([k,title])=><label key={k}><input type="checkbox" disabled={!editing} checked={!!p[k]} onChange={e=>patch({[k]:e.target.checked})}/>{title}</label>)}</div></div>
 <div className="imagebox">
 <input hidden type="file" accept="image/png,image/jpeg,image/webp" aria-label="Product image" ref={input} onChange={file}/>
 <button type="button" aria-label={editing?'Upload image':'Share product image'} disabled={!p.image&&!editing} onClick={()=>editing?input.current.click():share(p)}><Photo item={p}/>{editing&&<Camera/>}</button>
 {editing&&<button type="button" disabled={reading} onClick={()=>input.current.click()}>{reading?"Preparing…":p.image?"Change photo":"Add photo"}</button>}
 {p.image&&<div className="row"><button type="button" onClick={()=>share(p)}><Share2/>Share</button>{editing&&<button type="button" aria-label="Clear image" onClick={()=>patch({image:''})}><X/></button>}</div>}
 </div></div>
 <div className="tabs">{tabs.map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>showTab(t)}>{t}</button>)}</div>
 {tab===tabs[0]&&<><div className="columns"><div>
 {field('Product Type','type','text',['Consumable','Storable Product','Service'])}
 {field('Invoicing Policy','billing','text',['Ordered quantities','Delivered quantities'])}
 {!modern&&<p className="od-help">Storable products are physical items whose stock you can track. {p.billing==='Delivered quantities'?'Invoice based on the quantity delivered.':'Invoice based on the quantity ordered.'}</p>}
 {field('Unit of Measure','unit')}
 {field('Botanical Name','latin')}
 </div><div>
 {field(modern?'Sales Price ($)':'Sales Price','price','number')}
 {field('Customer Taxes (%)','tax','number')}
 {field('Cost ($)','cost','number')}
 {field('Product Category','category','text',categories)}
 {field('Internal Reference','reference')}
 {field('Barcode','barcode')}
 {field('Company','company')}
 </div></div>{field('Internal Notes','notes','area')}</>}
 {tab===tabs[1]&&<section><h3>Sizes and prices</h3><p>The first variant sets the main unit and sales price.</p>
 {p.variants.map((v,i)=><div className="row variant" key={i}>{['size','price'].map(k=><input key={k} type={k==='price'?'number':'text'} min="0" step=".01" placeholder={k==='size'?'Size':'Price ($)'} aria-label={k+' '+(i+1)} value={v[k]} disabled={!editing} onChange={e=>variants(p.variants.map((x,j)=>i===j?{...x,[k]:e.target.value}:x))}/>)}{editing&&<button type="button" aria-label="Remove variant" onClick={()=>variants(p.variants.filter((_,j)=>j!==i))}><Trash2/></button>}</div>)}
 {editing&&<button type="button" onClick={()=>variants([...p.variants,p.variants.length?{size:'',price:''}:{size:p.unit,price:p.price}])}><Plus/>Add variant</button>}</section>}
 {tab===tabs[2]&&<>{field('Sales Description','description','area')}<h3>Product images</h3><div className="photos">{[...new Set([p.image,...p.photos].filter(Boolean))].map(src=><button type="button" key={src} aria-pressed={p.image===src} onClick={()=>editing?patch({image:src}):share({...p,image:src})}><img src={src} alt={p.name}/></button>)}</div></>}
 {tab===tabs[3]&&<>{field('Vendor','vendor')}{field('Delivery Lead Time (days)','lead','number')}{field('Purchase Notes','purchaseNotes','area')}</>}
 {tab===tabs[4]&&<>{field('On Hand','quantity','number')}{field('Storage Location','location')}{field('Tracking','tracking','text',['No tracking','By lots','By serial number'])}{field('Weight (lb)','weight','number')}{field('Volume (ft³)','volume','number')}</>}
 {tab===tabs[5]&&<>{field('Income Account','income')}{field('Expense Account','expense')}</>}
 </div></form>
 <aside>
 {!modern&&<div className="od-chatter"><button onClick={()=>{edit(true);showTab(tabs[0]);requestAnimationFrame(()=>document.querySelector('#record textarea')?.focus())}}>Log note</button><button onClick={()=>showTab('Sales')}>Product images</button><button disabled={!p.image} onClick={()=>share(p)}><Share2/>Share</button></div>}
 <div className="record-preview"><h4>Product overview</h4><Photo item={p}/><h2>{p.name||'New product'}</h2><small>{p.category}</small><p>{money(p.price)}{p.unit&&p.price!==''?' / '+p.unit:''}</p>
 <button disabled={!p.image} onClick={()=>share(p)}><Share2/>Share image</button></div><h3><Clock/>{modern?'Activity':p.history.length?'Activity history':'Today'}</h3>
 {p.history.map((h,i)=><div className="event" key={i}><small>{new Date(h.date).toLocaleString()}</small><p>{h.text}</p></div>)}
 {!p.history.length&&<div className="event">{!modern&&<strong>Mountain West Products</strong>}{p.id?'Imported from Mountain West Products.':'Creating a new product…'}</div>}
 <div className="note"><b>Local inventory</b><p>Changes appear in the shop in this browser only. Odoo is unchanged.</p></div></aside></div>
 <div className="print"><Photo item={p}/><h2>{p.name}</h2>{p.reference} · {money(p.price)} / {p.unit}</div></>
}
