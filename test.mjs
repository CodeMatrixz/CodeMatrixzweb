import {handle} from './lib/handler.js'
import {memoryDB} from './test-db.mjs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const db=memoryDB()
const env={ADMIN_EMAIL:'test@example.org',ADMIN_PASSWORD:randomUUID()}
const auth={Authorization:'Basic '+Buffer.from(env.ADMIN_EMAIL+':'+env.ADMIN_PASSWORD).toString('base64')}
const origin='https://example.org'
const call=(path,body,headers={})=>handle(path.split('/')[1]==='admin'?'admin':path.split('/')[2],
  new Request(origin+path,{headers:{origin,'Content-Type':'application/json',...headers},
    ...(body?{method:'POST',body:JSON.stringify(body)}:{})}),env,db)
for(const name of ['business','admin','contact','careers']){
 const mod=await import('./api/'+name+'.js')
 assert.equal(typeof mod.default.fetch,'function')
}
const info=await (await call('/api/business')).json()
assert.equal((await call('/admin',null,{'oai-authenticated-user-email':env.ADMIN_EMAIL,'oai-authenticated-user-id':'test'})).status,401)
const enquiry={name:'Alex Example',email:'alex@example.org',message:'Test <details>',service:'web-mobile'}
assert.equal((await call('/api/contact',enquiry,{origin:'https://other.example.org'})).status,403)
assert.equal((await call('/api/contact',enquiry)).status,201)
const pdf=Buffer.alloc(3*1024*1024,32)
pdf.write('%PDF-1.4')
const job={fullName:enquiry.name,email:enquiry.email,position:info.positions[0],experience:'25',address:'Test Road 1234',phone:'1234567890',coverLetter:'Sample text for the local automated application check.',resume:pdf.toString('base64')}
assert.equal((await call('/api/careers',{...job,resume:'bad'})).status,422)
const result=await call('/api/careers',job)
assert.equal(result.status,201)
const {id}=await result.json()
const view=await call('/admin',null,auth)
assert.equal(view.status,200)
assert.match(await view.text(),/Test &lt;details&gt;/)
assert.equal((await call('/admin/resume/'+id)).status,401)
assert.deepEqual(Buffer.from(await (await call('/admin/resume/'+id,null,auth)).arrayBuffer()),pdf)
assert.equal((await call('/admin/review/'+id,{},auth)).status,303)
assert.match(await (await call('/admin',null,auth)).text(),/application · reviewed/)
console.log('Passed intake, origin checks, admin access, 3 MiB PDF round trip and review.')
execFileSync(process.execPath,['local.mjs','--check'],{stdio:'inherit',cwd:import.meta.dirname})
