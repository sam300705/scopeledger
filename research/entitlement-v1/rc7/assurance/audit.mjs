import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>JSON.parse(readFileSync(f+'.json'))
const q=read('queries'), labels=read('labels'), sources=read('sources')
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const old=new Set(read('../../rc6/assurance/queries').map(x=>norm(x.query)))
const seen=new Set(),ids=new Set(),scopes=new Map(),groups={},topics=new Map()
const bytes=Buffer.byteLength
assert.equal(q.length,2880)
assert.equal(labels.length,q.length)
for(const [i,{query,passages,k}] of q.entries()){
  const l=labels[i],gold=l.sets[0]??[],n=gold.length
  assert.deepEqual(Object.keys(q[i]).sort(),['k','passages','query'])
  assert.equal(k,3)
  const key=norm(query)
  assert(key&&!seen.has(key)&&!old.has(key)&&bytes(query)<=512)
  seen.add(key)
  assert.equal(passages.length,8)
  assert.equal(new Set(passages.map(p=>p.id)).size,8)
  assert.equal(new Set(passages.map(p=>p.text)).size,8)
  const pool=passages.reduce((s,p)=>s+bytes(p.text),0)
  assert(pool<=2**20)
  const scope=passages[0].id
  if(!scopes.has(scope)){
    scopes.set(scope,{passages,counts:[]})
    for(const p of passages){
      assert(!ids.has(p.id))
      ids.add(p.id)
    }
  }
  const g=scopes.get(scope)
  assert.deepEqual(g.passages,passages)
  g.counts.push(n)
  assert.equal(l.sets.length,+(n>0))
  assert.equal(n>0,Number.isInteger(l.value))
  assert(n<=3&&new Set(gold.map(h=>h.id)).size===n)
  for(const p of passages){
    assert.deepEqual(Object.keys(p).sort(),['endByte','id','revision','startByte','text'])
    for(const s of [p.id,p.revision]) assert(/^[0-9a-f]{20}$/.test(s)&&!query.includes(s))
    assert(p.startByte>=0&&p.endByte===p.startByte+bytes(p.text))
    assert(Buffer.from(sources[p.id]).subarray(p.startByte,p.endByte).equals(Buffer.from(p.text)))
  }
  const counts=topics.get(l.topic)??[0,0,0,0]
  counts[n]++
  topics.set(l.topic,counts)
  for(const bucket of ['all',l.lang,l.frame]){
    const r=(groups[bucket]??={})[n]??={rows:0,queryBytes:0,poolBytes:0,firstIdNibble:0,
      goldNibble:0,goldBytes:0,positions:Array(8).fill(0)}
    r.rows++
    r.queryBytes+=bytes(query)
    r.poolBytes+=pool
    r.firstIdNibble+=parseInt(scope[0],16)
    for(const h of gold){
      const j=passages.findIndex(p=>p.id===h.id)
      const {text,...hit}=passages[j]
      assert.deepEqual(h,hit)
      assert(!text.includes('UNSIGNED'))
      r.positions[j]++
      r.goldNibble+=parseInt(h.id[0],16)
      r.goldBytes+=bytes(text)
    }
  }
}
assert.equal(topics.size,36)
for(const counts of topics.values()) assert.deepEqual(counts,[20,40,12,8])
assert.equal(ids.size,Object.keys(sources).length)
assert.equal(scopes.size,720)
for(const {counts} of scopes.values()) assert.match(counts.sort().join(''),/^011[23]$/)
for(const bucket of Object.values(groups)){
  assert.equal(bucket[0].rows*2,bucket[1].rows)
  assert.equal(bucket[0].rows,(bucket[2]?.rows??0)+(bucket[3]?.rows??0))
  for(const [size,r] of Object.entries(bucket)){
    for(const key of ['queryBytes','poolBytes','firstIdNibble','goldNibble','goldBytes']){
      const count=r.rows*(key.startsWith('gold')?Number(size):1)
      r[key]=count?+(r[key]/count).toFixed(3):null
    }
  }
}
console.log(JSON.stringify(groups,null,2))
