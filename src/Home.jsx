import React,{useState} from 'react'
import {Sprout,ArrowRight,ChevronRight,ChevronLeft} from 'lucide-react'
import {mail} from './data'
const slides=[
 ['Mountain Home, Idaho','Herbal goods,','made with care.','Explore tinctures, salves and blends made with plants we grow and gather in Idaho.','Shop all products','/shop/'],
 ['Learn with us','Herb walks','& workshops.','Explore the landscape around Mountain Home with Renee and Steven.','Explore events','/events/'],
 ['Mountain West formulas','Discover our','herbal blends.','Find herbal blends and ask our team about their ingredients.','Shop formulas','/shop/formulas/']
]
export function Hero(){
 const [i,set]=useState(0)
 const [tag,title,accent,copy,cta,href]=slides[i]
 return <section className={'hero slide'+i} aria-label="Store highlights" aria-roledescription="carousel">
 <div key={i} className="scene"/>
 <div className="copy" aria-live="polite">
 <b><Sprout/> {tag}</b>
 <h1>{title}<br/><i>{accent}</i></h1>
 <p>{copy}</p>
 <div className="actions"><a className="btn" href={href}>{cta} <ArrowRight/></a><a className="under" href="/about/">Our story</a></div>
 <div className="slides"><button aria-label="Previous slide" onClick={()=>set((i+2)%3)}><ChevronLeft/></button>
 {slides.map((s,j)=><button key={j} aria-label={'Slide '+(j+1)} aria-pressed={j===i} onClick={()=>set(j)}/>)}
 <button aria-label="Next slide" onClick={()=>set((i+1)%3)}><ChevronRight/></button></div></div></section>
}
export function Newsletter(){
 const [draft,set]=useState('')
 return <section className="newsletter"><div><h2>Notes from Mountain Home</h2><p>Request news about herb walks, workshops and new products.</p></div>
 <div><form className="inline" onSubmit={e=>{e.preventDefault();set('mailto:'+mail+'?subject=Newsletter%20request&body='+encodeURIComponent('Please subscribe '+e.currentTarget.email.value+' to Mountain West updates.'))}}>
 <input type="email" name="email" aria-label="Newsletter email" required placeholder="Your email address" onChange={()=>set('')}/><button className="btn">Subscribe</button></form>
 {draft?<a className="under" href={draft}>Send the request in your email app →</a>:<small>Subscription requests are sent by email.</small>}</div></section>
}
