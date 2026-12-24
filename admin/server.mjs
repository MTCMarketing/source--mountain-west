import {dev,preview} from 'astro'
import {mkdirSync} from 'node:fs'
mkdirSync('.inventory',{recursive:true})
const port=Number(process.env.ADMIN_PORT||4322)
const server=await (process.env.ADMIN_PREVIEW==='1'?preview:dev)({server:{host:'127.0.0.1',port},devToolbar:{enabled:false}})
console.log('Inventory ready at http://127.0.0.1:'+(server.address?.port??port)+'/admin/')
