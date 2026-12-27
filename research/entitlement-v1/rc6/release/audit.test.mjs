import {audit} from './audit.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const row={family:'A',pool:['a','b','c'],gold:[['a','b'],['b','c']],
  candidate:['c','a'],baseline:['a'],replay:['c','a'],scopeLeaks:0}
test('alternative sets cannot be combined into a false complete result',()=>{
  const r=audit([{id:'1',...row},{id:'2',...row,candidate:['b','c']}])
  assert.equal(r.counts.complete,1)
  assert.equal(r.counts.multi,2)
  assert.equal(r.counts.replayMismatches,1)
  assert.equal(r.decision,'hold')
})
test('reject duplicate ids, wrong labels, missing leak evidence and duplicate hits',()=>{
  for(const patch of [{gold:[['x']]},{candidate:['a','a']},{scopeLeaks:undefined}])
    assert.throws(()=>audit([{id:'1',...row,...patch}]))
  assert.throws(()=>audit([1,2].map(()=>({...row,id:'x'}))))
})
test('paired positive and negative family regressions use exact strict limits',()=>{
  for(const n of [2,3]) {
    const set=Array.from({length:20},(_,i)=>({...row,id:String(i),candidate:i<n?[]:['a']}))
    const negatives=set.map((r,i)=>({...r,id:'n'+i,family:'B',gold:[],baseline:[],candidate:i<n?['b']:[]}))
    const {counts}=audit([...set,...negatives])
    assert.equal(counts.seriousRegressions,n===2?0:2)
    assert.equal(counts.falseHits,n)
  }
})
test('passing technical counts still require independent review',()=>{
  const set=Array.from({length:2700},(_,i)=>{
    const candidate=i<600?[]:['a','b']
    return {...row,id:String(i),family:String(i%30),gold:i<600?[]:row.gold,
      baseline:[],candidate,replay:candidate}
  })
  assert.equal(audit(set).decision,'research-review-only')
  set[1000].candidate=['a','b','outside']
  assert.deepEqual(audit(set).failures,['citations','replay'])
})
