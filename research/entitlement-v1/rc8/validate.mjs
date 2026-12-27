// Diagnostic contract checks only. Structural validity never establishes relevance.
import assert from 'node:assert/strict'
import {fields,key,snapshot,validateQuery} from '../rc6/retrieval/input.mjs'

function ordered(list,pool,min,max){
  assert(Array.isArray(list)&&list.length>=min&&list.length<=max)
  let last=-1
  for(const hit of list){
    assert(fields(hit,['id','revision','startByte','endByte']))
    const index=pool.indexOf(key(hit))
    assert(index>last)
    last=index
  }
}
function reasons(values,needed){
  assert(Array.isArray(values)&&Boolean(values.length)===needed)
  for(const text of values) assert(typeof text==='string'&&text.trim())
}
export function validate(q,trace,returned){
  assert(fields(q,['query','passages','k'])&&q.k===3)
  validateQuery(q.query)
  const pool=new Set(snapshot(q.passages).map(key))
  assert(fields(trace,['shortlist','proposals','reviews','hits','reasons']))
  const {shortlist,proposals,reviews,hits}=trace
  assert(Array.isArray(shortlist))
  const order=shortlist.map(key)
  ordered(shortlist,order,1,12)
  assert(order.every(k=>pool.has(k)))
  assert(Array.isArray(proposals)&&proposals.length>=1&&proposals.length<=32)
  assert(Array.isArray(reviews)&&reviews.length===proposals.length)
  const seen=new Set()
  let selected=[]
  for(let i=0;i<proposals.length;i++){
    const p=proposals[i], r=reviews[i]
    ordered(p,order,1,3)
    const signature=JSON.stringify(p.map(key))
    assert(!seen.has(signature))
    seen.add(signature)
    assert(fields(r,['status','selected','reasons']))
    const pass=r.status==='supported'
    assert(pass||['missing','conflict','ambiguous','unparsed'].includes(r.status))
    assert.deepEqual(r.selected,pass?p:[])
    reasons(r.reasons,!pass)
    if(pass&&!selected.length) selected=p
  }
  assert.deepEqual(hits,selected)
  assert.deepEqual(returned,hits)
  reasons(trace.reasons,!hits.length)
}
