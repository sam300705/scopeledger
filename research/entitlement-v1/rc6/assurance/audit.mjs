import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cite,score} from './score.mjs'
const [queries,labels,sources]=['queries','labels','sources'].map(f=>JSON.parse(readFileSync(f+'.json')))
const unique=new Set(), inputs=new Set(), families=new Map(), owners=new Map()
assert.equal(queries.length,labels.length)
for(const [i,q] of queries.entries()){
  assert.deepEqual(Object.keys(q).sort(),['k','passages','query'])
  assert.equal(q.k,3)
  const norm=q.query.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  assert(norm&&!unique.has(norm),String(i))
  unique.add(norm)
  inputs.add(JSON.stringify(q))
  const ids=q.passages.map(p=>p.id)
  assert.equal(new Set(ids).size,ids.length)
  const l=labels[i]
  for(const p of q.passages){
    assert.deepEqual(Object.keys(p).sort(),['endByte','id','revision','startByte','text'])
    assert.match(p.id,/^[a-f0-9]{16}$/)
    assert.equal(p.revision,'1')
    assert(!q.query.includes(p.id))
    assert(p.text.length && p.endByte===p.startByte+Buffer.byteLength(p.text))
    assert.equal(Buffer.from(sources[p.id]).subarray(p.startByte,p.endByte).toString(),p.text)
    const owner=owners.get(p.id)
    if(owner){
      assert.equal(l.reason,'direction')
      assert.deepEqual(owner,q.passages)
    }
    owners.set(p.id,q.passages)
  }
  const gold=l.sets[0]??[]
  assert(l.sets.length<=1 && (!l.sets.length||gold.length))
  const counts=families.get(l.family)??[0,0,0,0]
  counts[gold.length]++
  families.set(l.family,counts)
  const perfect=score(q,l,gold,sources)
  assert.deepEqual(perfect.errors,[])
  assert.equal(perfect.complete,+!!gold.length)
  assert.equal(perfect.sixths,gold.length?6:0)
  assert.equal(perfect.falseHit,0)
  const empty=score(q,l,[],sources)
  assert(empty.abstain&&!empty.recall&&!empty.complete&&!empty.falseHit)
  const wrong=q.passages.filter(p=>!gold.some(g=>g.id===p.id)).map(cite)
  const shuffled=score(q,l,[...wrong.slice(0,2),...gold].slice(0,3),sources)
  assert.equal(shuffled.sixths,gold.length?2:0)
  assert.equal(shuffled.falseHit,+!gold.length)
  assert.equal(shuffled.complete,+(gold.length===1))
  const h=wrong[0]
  const foreign=queries.find(x=>!ids.includes(x.passages[0].id))
  for(const [hits,error] of [[[h,h],'duplicate'],[[{...h,startByte:0}],'invalid'],
      [[cite(foreign.passages[0])],'foreign'],[wrong.slice(0,4),'contract'],[null,'contract'],
      [[{...h,id:'?'}],'unknown']]){
    const bad=score(q,l,hits,sources)
    assert(bad.errors.includes(error)&&!bad.recall&&!bad.complete&&!bad.abstain)
    assert.equal(bad.falseHit,+!gold.length)
  }
}
assert.equal(inputs.size,2880)
assert.equal(owners.size,Object.keys(sources).length)
assert.equal(families.size,36)
for(const counts of families.values()) assert.deepEqual(counts,[20,40,16,4])
console.log('PASS',unique.size,'unique queries',families.size,'families',owners.size,'sources')
