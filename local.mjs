// Run with Node.js 24. This helper never reads production credentials.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync, mkdtempSync, rmSync, readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const tmp = mkdtempSync(join(process.cwd(),'matrixz-'))
let worker
try {
  const dest=join(tmp,'worker.mjs')
  execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'),
    ['-X','utf8','scripts/package-site.py',join(tmp,'site.tar.gz'),'--worker-copy',dest],{stdio:'inherit'})
  worker=(await import(pathToFileURL(dest).href)).default
} finally { rmSync(tmp,{recursive:true,force:true}) }

const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0001_business_intake.sql','utf8'))
const DB={
  prepare:sql=>({bind:(...values)=>()=>db.prepare(sql).run(...values)}),
  batch(operations){
    db.exec('BEGIN')
    try {
      const results=operations.map(run=>run())
      db.exec('COMMIT')
      return results
    } catch(error) {db.exec('ROLLBACK');throw error}
  }
}
const origin='http://127.0.0.1:8787'
const run=request=>worker.fetch(request,{DB},{waitUntil:task=>task.catch(console.error)})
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
  db.close()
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
