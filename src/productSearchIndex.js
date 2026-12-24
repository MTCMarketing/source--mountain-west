import products from './products.json' with {type:'json'}
import details from './details.json' with {type:'json'}
import {categories} from './data.js'

const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f'’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const aliases=['tincture singles','formula blends blend','topical skincare','supplies equipment','classes class education','cooking extracts extract']
function entry(p){
 const name=normalize(p.name)
 const latin=normalize(p.latin||details[p.slug]?.latin||'')
 const primary=normalize([name,latin,details[p.slug]?.title||''].join(' '))
 const extra=normalize([p.c===2?'':categories[p.c],aliases[p.c],p.c===4&&name.includes('walk')?'herb walks':'',p.c===0&&name.includes('root')?'roots':''].join(' '))
 return {p,name,latin,primary,words:[...new Set(primary.split(' '))],tags:extra.split(' ')}
}
const index=products.map(entry)
// Bounded edit distance with adjacent letter swaps.
function similar(a,b){
 const limit=a.length>=8?2:1
 if(a.length<4||Math.abs(a.length-b.length)>limit||b.length<4)return false
 let prev=Array.from({length:b.length+1},(_,i)=>i),older
 for(let i=1;i<=a.length;i++){
  const row=[i]
  for(let j=1;j<=b.length;j++){
   row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]))
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],older[j-2]+1)
  }
  if(Math.min(...row)>limit)return false
  older=prev;prev=row
 }
 return prev[b.length]<=limit
}
function score(row,term){
 if(row.name===term)return 100
 if(row.words.includes(term))return 60
 if(row.words.some(w=>w.startsWith(term)))return 48
 if(term.length>2&&row.primary.includes(term))return 35
 if(term.length>=3&&row.tags.some(w=>w.startsWith(term)))return 26
 if(term.length>3&&term.endsWith('s')&&row.words.includes(term.slice(0,-1)))return 45
 return 0
}
export function searchProducts(query,allowed=()=>true,items){
 const q=normalize(query)
 const pool=(items?items.map(entry):index).filter(row=>allowed(row.p))
 if(!q)return pool.map(row=>row.p)
 const terms=[...new Set(q.split(' '))].slice(0,15)
 function rank(fuzzy){
 const cache=new Map()
 function close(t,w){
  const k=t+' '+w
  if(!cache.has(k))cache.set(k,similar(t,w))
  return cache.get(k)
 }
 const ranked=[]
 for(const row of pool){
  let value=0
  for(const t of terms){
   const points=score(row,t)||(fuzzy&&[...row.words,...row.tags].some(w=>close(t,w))?10:0)
   if(!points){value=0;break}
   value+=points
  }
  if(row.name.replaceAll(' ','')===q.replaceAll(' ',''))value+=200
  if(value)ranked.push({p:row.p,value:value+(row.name.startsWith(q)?30:0)+(row.latin===q?60:0)})
 }
 return ranked.sort((a,b)=>b.value-a.value||a.p.name.localeCompare(b.p.name)).map(x=>x.p)
 }
 const exact=rank(false)
 return exact.length?exact:rank(true)
}

