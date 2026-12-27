import test from 'node:test'
import assert from 'node:assert/strict'
import {assess} from './gate.mjs'
// Exact thresholds. Rank buckets count first relevant hits, never total passages.
const edge = Object.freeze({answerable:2100,unsupported:600,multi:600,
  rank1:1470,rank2:420,rank3:0,baselineHits:1785,complete:480,falseHits:30,
  invalidCitations:0,scopeLeaks:0,replayMismatches:0,seriousRegressions:0,families:30})
test('all exact thresholds permit only research review',()=>{
  assert.deepEqual(assess(edge),{decision:'research-review-only',failures:[]})
})
for (const [name,patch] of Object.entries({
  recall:{rank2:419},gain:{baselineHits:1786},mrr:{rank2:419,rank3:1},
  multiComplete:{complete:479},falseHits:{falseHits:31},regressions:{seriousRegressions:1},
  citations:{invalidCitations:1},isolation:{scopeLeaks:1},replay:{replayMismatches:1}
})) test(name,()=>{
  const result=assess({...edge,...patch})
  assert.equal(result.decision,'hold')
  assert.ok(result.failures.includes(name))
})
test('missing fields and malformed counts hold',()=>{
  for (const key of Object.keys(edge))
    for (const value of [undefined,null,-1,0.5,NaN,Infinity,'0'])
      assert.equal(assess({...edge,[key]:value}).decision,'hold')
})
test('undersized or impossible totals hold',()=>{
  for(const patch of [{multi:599},{families:29},{answerable:2099},{rank1:2101},
    {complete:601},{unsupported:599},{multi:2101},{baselineHits:2101}])
    assert.equal(assess({...edge,...patch}).decision,'hold')
})
