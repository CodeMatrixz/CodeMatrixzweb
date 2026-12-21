import {createHash,timingSafeEqual} from 'node:crypto'
import business from '../src/business.json' with {type:'json'}
import {admin} from './inbox.js'
import {json,receive} from './intake.js'
import {database} from './database.js'

function authorized(request,env) {
  const header=request.headers.get('authorization') || ''
  if(!/^Basic [A-Za-z0-9+/]+=*$/i.test(header)) return false
  const digest=value=>createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(Buffer.from(header.slice(6),'base64')),
    digest(env.ADMIN_EMAIL+':'+env.ADMIN_PASSWORD))
}

export async function handle(route,request,env=process.env,db=env.DATABASE_URL?database():null) {
  try {
    const config={DB:db,RESEND_API_KEY:env.RESEND_API_KEY,EMAIL_FROM:env.EMAIL_FROM,
      INTAKE_NOTIFICATION_EMAIL:env.INTAKE_NOTIFICATION_EMAIL}
    if(route==='admin') {
      if(!env.ADMIN_EMAIL || !(env.ADMIN_PASSWORD?.length>=24)) return json({message:'Inbox disabled.'},503)
      if(!authorized(request,env)) return new Response('Sign in to the inbox.',{status:401,headers:{
        'WWW-Authenticate':'Basic realm="Code Matrixz Inbox", charset="UTF-8"','Cache-Control':'private, no-store'}})
      const {pathname,searchParams:q}=new URL(request.url)
      const path=pathname.startsWith('/admin/') ? pathname :
        q.has('action') ? '/admin/'+q.get('action')+'/'+q.get('id') : '/admin'
      return await admin(request,config,path)
    }
    if(route==='business' && request.method==='GET') return json(business)
    if(['careers','contact'].includes(route) && request.method==='POST')
      return await receive(request,config,route==='careers',business)
    return json({message:'Method not allowed.'},405)
  } catch {
    return json({message:'Service temporarily unavailable.'},503)
  }
}
