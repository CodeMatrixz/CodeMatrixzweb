// Use a pooled PostgreSQL URL. Each submission and all its PDF parts commit together.
let poolPromise
async function pool() {
  poolPromise ??= import('pg').then(({default: pg}) => {
    const db = new pg.Pool({connectionString:process.env.DATABASE_URL, max:3,
      connectionTimeoutMillis:8000, idleTimeoutMillis:10000, allowExitOnIdle:true})
    db.on('error',()=>console.error('PostgreSQL pool connection failed'))
    return db
  })
  return poolPromise
}
export function database(getPool=pool) {
  return {
    prepare(sql) {
      let i=0
      const text=sql.replaceAll('?',()=>'$'+(++i))
      return {bind(...values) {
        const run=async()=> (await getPool()).query(text,values)
        return {text,values,run,async all(){return {results:(await run()).rows}}}
      }}
    },
    async batch(statements) {
      const client=await (await getPool()).connect()
      try {
        await client.query('BEGIN')
        for(const {text,values} of statements) await client.query(text,values)
        await client.query('COMMIT')
      } catch(err) {
        await client.query('ROLLBACK')
        throw err
      } finally { client.release() }
    }
  }
}
