import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {database} from './lib/database.js'
export function memoryDB(){
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./drizzle/0001_business_intake.sql',import.meta.url),'utf8'))
  const client={
    async connect(){return client},
    release(){},
    async query(sql,values=[]){
      const stmt=db.prepare(sql.replace(/\$\d+/g,'?'))
      return {rows:stmt.all(...values)}
    }
  }
  return database(async()=>client)
}
