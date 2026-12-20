// Fictional offline experiment only. The host owns the DB and supplies the
// authenticated principal, current clock and reviewed evidence records.
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min
export function split(events,q,at,known){
  if(!integer(q,1)||!integer(at)||!integer(known))throw Error('invalid input')
  const totals={grant:0,amend:0,consume:0,reverse:0,reserve:0,release:0}
  let grants=0
  for(const e of events){
    if(!integer(e.at)||!integer(e.recorded))return null
    if(e.at>at||e.recorded>known)continue
    if(!Object.hasOwn(totals,e.kind)||typeof e.evidence!=='string'||!e.evidence.trim()||!Number.isSafeInteger(e.units)||
      (e.kind!=='amend'&&e.units<0))return null
    if(e.kind==='grant')grants++
    totals[e.kind]+=e.units
    if(!Number.isSafeInteger(totals[e.kind]))return null
  }
  const A=totals.grant+totals.amend,C=totals.consume-totals.reverse,R=totals.reserve-totals.release
  if(grants!==1||![A,C,R].every(n=>integer(n)))return null
  const B=Math.max(0,A-C-R),included=Math.min(q,B)
  return {A,C,R,B,included,extra:q-included}
}
export function initialize(db){
  db.exec(`CREATE TABLE book(tenant,project,term,revision INTEGER,complete INTEGER,
    PRIMARY KEY(tenant,project,term));
    CREATE TABLE access(tenant,project,actor,role,PRIMARY KEY(tenant,project,actor));
    CREATE TABLE entry(tenant,project,term,kind,units,at,recorded,evidence);
    CREATE TABLE conflict(tenant,project,term,actor,token,reason,expected,observed,quantity,recorded,
      UNIQUE(tenant,project,term,actor,token,reason,expected,observed,quantity));
    CREATE TABLE audit(tenant,project,term,actor,token,payload,result,recorded,
      PRIMARY KEY(tenant,project,term,token));`)
}
export function evaluate(db,actor,input,now,commit=false){
  if(!input||typeof commit!=='boolean'||
    Object.keys(input).sort().join(',')!=='project,q,revision,tenant,term,token')throw Error('invalid input')
  const {tenant,project,term,q,revision,token}=input
  const keys=[tenant,project,term]
  if(![...keys,actor,token].every(s=>typeof s==='string'&&s.trim())||
     !integer(now)||!integer(revision)||!integer(q,1))throw Error('invalid input')
  const where='tenant=? AND project=? AND term=?'
  db.exec(commit?'BEGIN IMMEDIATE':'BEGIN')
  try{
    const {role} = db.prepare('SELECT role FROM access WHERE tenant=? AND project=? AND actor=?')
      .get(tenant,project,actor)??{}
    if(!['owner','reviewer'].includes(role))throw Error('denied')
    const book=db.prepare('SELECT * FROM book WHERE '+where).get(...keys)
    if(!book)throw Error('denied')
    // Only reachable before any reservation or audit write. Deduplicate retries.
    function conflict(reason){
      if(commit){
        db.prepare('INSERT INTO conflict VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING')
          .run(...keys,actor,token,reason,revision,book.revision,q,now)
        db.exec('COMMIT')
      }
      throw Error(reason)
    }
    const payload=JSON.stringify([actor,q,revision])
    const prior=db.prepare('SELECT * FROM audit WHERE '+where+' AND token=?').get(...keys,token)
    if(commit&&prior){
      if(prior.payload!==payload)conflict('key conflict')
      db.exec('COMMIT')
      return JSON.parse(prior.result)
    }
    if(book.revision!==revision)conflict('review revision')
    const rows=db.prepare('SELECT * FROM entry WHERE '+where).all(...keys)
    const result=book.complete===1?split(rows,q,now,now):null
    if(commit){
      if(!result)conflict('unknown evidence')
      if(db.prepare('UPDATE book SET revision=revision+1 WHERE '+where+' AND revision=?')
        .run(...keys,revision).changes!==1)throw Error('review revision')
      if(result.included)db.prepare('INSERT INTO entry VALUES(?,?,?,?,?,?,?,?)')
        .run(...keys,'reserve',result.included,now,now,token)
      db.prepare('INSERT INTO audit VALUES(?,?,?,?,?,?,?,?)')
        .run(...keys,actor,token,payload,JSON.stringify(result),now)
    }
    db.exec('COMMIT')
    return result
  }catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error}
}
