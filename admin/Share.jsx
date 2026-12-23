import React,{useEffect,useRef,useState} from 'react'
import {X,Download,Copy,Share2} from 'lucide-react'

export default function Share({item,close}){
 const modal=useRef(),canvas=useRef()
 const [image,choose]=useState(item.image),[format,resize]=useState('Original')
 const [text,caption]=useState([item.name,item.description,'Mountain West Products · Mountain Home, Idaho'].filter(Boolean).join('\n'))
 const [file,set]=useState(null),[status,say]=useState('')
 useEffect(()=>{modal.current.showModal()},[])
 useEffect(()=>{
 let stale=false
 set(null);say('')
 const img=new Image()
 img.onload=()=>{
 if(stale)return
 const c=canvas.current
 c.width=format==='Original'?img.naturalWidth:1080
 c.height=format==='Original'?img.naturalHeight:format==='Square'?1080:1350
 const ctx=c.getContext('2d')
 if(format==='Original')ctx.drawImage(img,0,0)
 else{
 ctx.fillStyle='#faf4e8';ctx.fillRect(0,0,c.width,c.height)
 const scale=Math.min(1010/img.width,(c.height-242)/img.height)
 const w=img.width*scale,h=img.height*scale
 ctx.drawImage(img,(1080-w)/2,38+(c.height-242-h)/2,w,h)
 ctx.textAlign='center';ctx.fillStyle='#203f30';ctx.font='bold 60px Georgia'
 ctx.fillText(item.name||'Mountain West',540,c.height-104,980)
 ctx.font='600 28px sans-serif';ctx.fillStyle='#865130'
 ctx.fillText('M O U N T A I N   W E S T   P R O D U C T S',540,c.height-46)
 }
 c.toBlob(blob=>{if(!stale&&blob)set(new File([blob],(item.name||'product').replace(/[^\w-]+/g,'-')+'-'+format+'.png',{type:'image/png'}))},'image/png')
 }
 img.onerror=()=>say('Could not load this image. Choose another photo.')
 img.src=image
 return ()=>{stale=true}
 },[image,format])
 const native=file&&navigator.canShare?.({files:[file]})
 async function run(fn,success){
 try{await fn();say(success)}catch(e){if(e.name!=='AbortError')say('Sharing unavailable. Download the image and copy the caption instead.')}
 }
 function download(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download=file.name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),10000)
 say('PNG downloaded. Attach it to your social post.')
 }
 return <dialog ref={modal} onClose={close} aria-label="Share product image">
 <div className="row between"><h2>Share product image</h2><button onClick={close} aria-label="Close"><X/></button></div>
 <div className="sharebody"><div><canvas ref={canvas} aria-label="Social image preview"/>
 <div className="photos">{[...new Set([item.image,...item.photos])].map((src,i)=><button key={src} aria-pressed={image===src} onClick={()=>choose(src)}><img src={src} alt={'Photo '+(i+1)}/></button>)}</div></div>
 <div><b>Image format</b><div className="formats row">{['Original','Square','Portrait'].map(x=><button key={x} aria-pressed={x===format} onClick={()=>resize(x)}>{x}</button>)}</div>
 <label>Caption<textarea value={text} rows={5} onChange={e=>caption(e.target.value)}/></label>
 <div className="row"><button onClick={()=>run(()=>navigator.clipboard.writeText(text),'Caption copied')}><Copy/>Copy caption</button>
 <button disabled={!file} onClick={()=>run(()=>navigator.clipboard.write([new ClipboardItem({'image/png':file})]),'Image copied')}><Copy/>Copy image</button></div>
 <button className="primary wide" disabled={!file} onClick={download}><Download/>Download PNG</button>
 {native?<button className="wide" onClick={()=>run(()=>navigator.share({files:[file],title:item.name,text}),'Shared')}><Share2/>Share via device</button>:<p>Download the image and paste your caption into Facebook, Instagram or another app.</p>}
 <p role="status">{status}</p></div></div></dialog>
}
