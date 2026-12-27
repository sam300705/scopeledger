import assert from 'node:assert/strict'
import test from 'node:test'
import {score} from '../release/score.mjs'

function study() {
  return Array.from({length:2880},(_,i)=>{
    const n=Math.floor(i/36)
    const good=n<60
    const hits=['a','b','c'].slice(0,n<4?3:n<20?2:good?1:0)
    return {id:String(i),family:String(i%36),pool:['a','b','c'],gold:good?[hits]:[],
      hits,rc3:hits,shortlist:['a','b','c'],integrity:true,oracle:good}
  })
}
test('ceiling baseline permits a perfect candidate',()=>{
  assert.equal(score(study()).decision,'research-review-only')
})
test('reject all-empty and all-return, even with valid citations',()=>{
  assert.equal(score(study().map(r=>({...r,hits:[]}))).checks.recall,false)
  assert.equal(score(study().map(r=>({...r,hits:r.pool}))).checks.unsupported,false)
})
test('two-point paired tolerance and five percent false-hit cap are exact',()=>{
  const rows=study()
  for(let i=0;i<43;i++) rows[i].hits=[]
  for(let i=2160;i<2196;i++) rows[i].hits=['a']
  assert.equal(score(rows).decision,'research-review-only')
  rows[43].hits=[]
  rows[2196].hits=['a']
  const {checks}=score(rows)
  assert.ok(!checks.paired&&!checks.unsupported)
})
test('strict family cutoff, missing evidence and invalid traces',()=>{
  const rows=study()
  for(let i=0;i<6;i++) rows[i*36].hits=[]
  assert.deepEqual(score(rows).serious,[])
  rows[216].hits=[]
  assert.deepEqual(score(rows).serious,['0'])
  rows[1].integrity=false
  rows[2].hits=['foreign']
  rows[3].hits=['b','a']
  assert.equal(score(rows).integrityFailures,3)
  assert.equal(score([]).decision,'hold')
})
