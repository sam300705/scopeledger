import test from 'node:test'
import assert from 'node:assert/strict'
import { corpus,key } from './audit.mjs'
import { breakdown } from './breakdown.mjs'
const lookup=new Map(corpus().map(r=>[r.query,r.gold]))
const doubles={
  perfect:({query})=>structuredClone(lookup.get(query)),
  abstain:()=>[],
  wrong:({query,passages})=>{
    const {text,...hit}=passages.find(p=>!lookup.get(query).some(h=>key(h)===key(p)))
    return [hit]
  }
}
const results={}
for (const [name,fn] of Object.entries(doubles)) {
  const result=results[name]=breakdown(fn)
  test(name,()=>{
    const score=Number(name==='perfect')
    const negatives=name==='wrong'?60:0
    assert.deepEqual(result.report,{v:1,queries:330,answerable:270,recallAt3:score,
      mrrAt3:score,negativeHits:negatives,invalidHits:0})
    assert.equal(result.falsePositives.length,negatives)
    assert.equal(Object.keys(result.families).length,11)
    for (const family of Object.values(result.families)) {
      assert.equal(family.queries,30)
      assert.equal(family.recallAt3,family.answerable?score:0)
      assert.equal(family.mrrAt3,family.answerable?score:0)
      assert.equal(family.negativeHits,family.answerable?0:negatives/2)
    }
  })
}
test('invalid runner rejection',()=>{
  const r=breakdown(()=>[null])
  assert.equal(r.accepted,false)
  assert.equal(r.invalid.length,330)
})
if (process.env.WRITE_DOUBLE_REPORT==='1') {
  const {writeFileSync}=await import('node:fs')
  writeFileSync(new URL('doubles.json',import.meta.url),JSON.stringify(results,null,2)+'\n')
}
