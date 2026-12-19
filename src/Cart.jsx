import {mail} from './data'
import React,{useState,useEffect} from 'react'
import {Trash2,ShoppingBag,CheckCircle,CreditCard,Wallet} from 'lucide-react'
import {offer,save,read,find,money,useData,url,totals,notify} from './commerce'

export function Quantity({value,max,onChange}){
 return <div className="counter"><button type="button" disabled={value<=1} aria-label="Decrease quantity" onClick={()=>onChange(value-1)}>−</button>{value}<button type="button" disabled={value>=max} aria-label="Increase quantity" onClick={()=>onChange(value+1)}>+</button></div>
}
function Empty(){
 return <div className="empty"><ShoppingBag/><h2>Your cart is empty</h2><p>Find a tincture, blend or workshop to get started.</p><a className="btn" href="/shop/">Browse products</a></div>
}
function Summary({cart,checkout}){
 const {subtotal}=totals(cart)
 return <div className="summary">
 <h3>Order summary</h3>
 <div>Shipping & tax <span>Confirmed by email</span></div>
 <div className="total">Subtotal <span>{money(subtotal)}</span></div>
 <p className="muted">We’ll confirm availability, shipping and the final total before arranging payment.</p>
 {!checkout&&<a className="btn" href="/checkout/">Review order →</a>}
 </div>
}
function Lines({cart,editable}){
 return cart.map(x=>{
 const p=find(x.slug),o=offer(p,x.size)
 return <div className="cartline" key={x.id}>
 <img alt="" src={p.bottle||p.art||p.images[0]}/>
 <div><a href={url(p)}>{p.name}</a><small>{[o.sizes[x.size],o.colors[x.color]].filter(Boolean).join(' · ')} · {money(o.price)} each</small>
 {editable?<Quantity value={x.qty} max={o.stock} onChange={qty=>save('cart',cart.map(y=>x.id===y.id?{...y,qty}:y))}/>:<small>Qty {x.qty}</small>}</div>
 <div>{money(x.qty*o.price)}{editable&&<button aria-label={'Remove '+p.name} onClick={()=>save('cart',cart.filter(y=>y.id!==x.id))}><Trash2/></button>}</div></div>
 })
}
export function Cart({drawer=false}){
 const cart=useData('cart',null)
 if(!cart)return <div className="skeleton"/>
 if(!cart.length)return <Empty/>
 return <div className={drawer?'':'checkout-grid'}><div><Lines cart={cart} editable/>
 <a className="under" href={drawer?'/cart/':'/shop/'}>{drawer?'View full cart':'Continue shopping'} →</a></div>
 <Summary cart={cart}/></div>
}
export function Checkout(){
 const cart=useData('cart',null)
 const [draft,set]=useState('')
 if(!cart)return <div className="skeleton"/>
 if(!cart.length)return <Empty/>
 function submit(e){
 e.preventDefault()
 const data=new FormData(e.currentTarget)
 const lines=cart.map(x=>{
 const p=find(x.slug)
 return x.qty+' × '+p.name+' — '+offer(p,x.size).sizes[x.size]
 })
 const body=['Please confirm availability and shipping for:',...lines,'','Listed subtotal: '+money(totals(cart).subtotal),'Shipping destination: '+data.get('destination'),data.get('message'),'',data.get('customer'),data.get('email')].join('\n')
 set(body)
 }
 return <div className="checkout-grid">
 <form className="formbox" onSubmit={submit} onInput={()=>set('')}>
 <h2>Request a quote</h2>
 <p>Send the team your list by email. We’ll reply with a quote before any payment is due.</p>
 <fieldset><legend>Your details</legend>
 <label>Name<input name="customer" autoComplete="name" required pattern=".*\S.*"/></label>
 <label>Email<input type="email" name="email" required autoComplete="email"/></label>
 </fieldset>
 <label>City, state and postal code<input name="destination" placeholder="For a shipping estimate" required pattern=".*\S.*"/></label>
 <label>Notes (optional)<textarea name="message" rows="3" maxLength={500}/></label>
 <button className="btn">Prepare order request</button>
 {draft&&<section aria-live="polite"><p>Review your request, then send it in your email app. You can also copy it to {mail}.</p>
 <textarea rows="7" aria-label="Order request" readOnly value={draft}/>
 <a className="btn" href={'mailto:'+mail+'?subject=Order%20request&body='+encodeURIComponent(draft)}>Open email draft →</a></section>}
 </form>
 <aside><Lines cart={cart}/><Summary checkout cart={cart}/></aside></div>
}
export function Confirmation(){
 return <div className="receipt"><h2>Order requests</h2><p>After you send a request, look for a reply from Mountain West with availability and your shipping quote.</p><a className="btn" href="/cart/">Return to cart</a></div>
}
