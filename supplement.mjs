import fs from 'node:fs'
import {load} from 'cheerio'
import sharp from 'sharp'

// These live product pages lack a usable category tile.
export async function supplement(catalog) {
 const st=catalog.find(p=>p.source==='/hibiscus-st')
 st.name='Hibiscus ST'

 for(const [slug,name] of [['gentian-st','Gentian ST'],['hibiscus','Hibiscus']]){
  const source='/'+slug
  if(catalog.some(p=>p.source===source)) continue
  const page='sources/audit/'+slug
  const download=async path=>{
   const response=await fetch('https://www.mtnwestproducts.com'+path)
   if(!response.ok) throw Error(path+' '+response.status)
   return Buffer.from(await response.arrayBuffer())
  }
  fs.mkdirSync('sources/audit',{recursive:true})
  if(!fs.existsSync(page))fs.writeFileSync(page,await download(source))
  const $=load(fs.readFileSync(page))
  const images=[]
  let art=null
  for(const el of $('main img').toArray()){
   const path=$(el).attr('src')
   if(!path?.startsWith('/web/image/')||/Coming|4x1/i.test(path))continue
   const id=path.split('/')[3],file='sources/'+id+'.img',dest='/'+id+'.webp'
   if(!fs.existsSync(file))fs.writeFileSync(file,await download(path))
   if(!fs.existsSync('public'+dest))await sharp(file).rotate().resize({width:900,withoutEnlargement:true}).webp({quality:87}).toFile('public'+dest)
   if(/white/i.test(path))art=dest
   if(!images.includes(dest))images.push(dest)
  }
  if(!images.length)throw Error('Missing gallery '+slug)
  const index=catalog.findIndex(x=>x.c!==0||x.name.localeCompare(name)>0)
  catalog.splice(index,0,{name,slug:slug==='hibiscus'?'hibiscus-nf':slug,c:0,images,bottle:null,art,source})
 }
}
