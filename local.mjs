import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {handle} from './lib/handler.js'
import {memoryDB} from './test-db.mjs'
import {extname} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const origin='http://127.0.0.1:8787'
const db=memoryDB()
const files=new Set(readdirSync('dist',{recursive:true}).map(x=>x.replaceAll('\\','/')))
const types={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json',txt:'text/plain',webp:'image/webp',woff2:'font/woff2',webmanifest:'application/manifest+json',mp3:'audio/mpeg'}
async function run(request){
 const path=new URL(request.url).pathname
 if(path.startsWith('/api/')||path==='/admin'||path.startsWith('/admin/')){
   const route=path.startsWith('/admin')?'admin':path.slice(5)
   return handle(route,request,{ADMIN_EMAIL:process.env.LOCAL_ADMIN_EMAIL,ADMIN_PASSWORD:process.env.LOCAL_ADMIN_PASSWORD},db)
 }
 let key=decodeURIComponent(path.slice(1)).replace(/\/$/,'')||'index'
 if(!files.has(key)||files.has(key+'.html')) key+='.html'
 if(!files.has(key))return new Response('Not found',{status:404})
 return new Response(readFileSync('dist/'+key),{headers:{'Content-Type':types[extname(key).slice(1)]||'application/octet-stream'}})
}
if (process.argv.includes('--check')) {
  const pages=readdirSync('dist',{recursive:true}).filter(x=>x.endsWith('.html'))
  const paths=new Set()
  for(const file of pages){
    const path=file==='index.html'?'/':'/'+file.replaceAll('\\','/').replace(/\.html$/,'')
    const response=await run(new Request(origin+path))
    assert.equal(response.status,200,path)
    const html=await response.text()
    assert.ok(html.includes('Code Matrixz'),path)
    for(const [,url] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) paths.add(url.replaceAll('&amp;','&'))
  }
  for (const path of paths) {
    const response=await run(new Request(origin+path))
    assert.equal(response.status,200,path)
    await response.arrayBuffer()
  }
  console.log('Verified',pages.length,'pages and',paths.size,'internal links and assets.')

} else {
  createServer(async (req,res)=>{
    try {
      if(req.headers.host!=='127.0.0.1:8787'||!req.url.startsWith('/')){res.writeHead(403).end();return}
      const init={headers:req.headers,method:req.method}
      if(req.method==='POST')Object.assign(init,{body:req,duplex:'half'})
      const result=await run(new Request(origin+req.url,init))
      const body=Buffer.from(await result.arrayBuffer())
      res.writeHead(result.status,Object.fromEntries(result.headers))
      res.end(body)
    } catch(error) {console.error(error);res.writeHead(500).end('Local preview error')}
  }).listen(8787,'127.0.0.1',()=>console.log('Open',origin))
}
