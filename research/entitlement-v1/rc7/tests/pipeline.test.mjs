import test from 'node:test'
import assert from 'node:assert/strict'
import {pipeline,bindScope,unavailable} from '../retrieval/pipeline.mjs'
import {passages,matrix} from './matrix.mjs'

const rows=passages(['Åsa may share files with Bea.','Bea may share files with Åsa.'])
const q={query:'Can Åsa share files with Bea?',k:3,passages:rows}
const accept=(_,hits)=>({status:'complete',selected:hits.slice(0,1),reasons:[]})

test('nonempty shortlist is inspected even without a word match',()=>{
  let called=0
  const {trace}=pipeline((request,hits)=>{
    called++
    assert.equal(hits.length,2)
    assert.ok(Object.isFrozen(request.passages[0]))
    return unavailable()
  })
  const result=trace({...q,query:'匿名'})
  assert.equal(called,1)
  assert.equal(result.hits.length,0)
  assert.equal(result.shortlist.length,2)
})

test('bad inspector output cannot expose verified hits',()=>{
  for(const inspector of [()=>null,()=>{throw Error()},(_,h)=>({...accept(q,h),reasons:['bad']}),
    (_,h)=>({...accept(q,h),selected:[h[0],h[0]]}),
    (_,h)=>({...accept(q,h),selected:[{...h[0],endByte:1}]}),
    (_,h)=>({...accept(q,h),status:'ambiguous'})]) {
    const r=pipeline(inspector).trace(q)
    assert.deepEqual(r.hits,[])
    assert.deepEqual(r.reasons,['INSPECTION_ERROR'])
  }
})

test('inspection can select complementary hits, ordered by shortlist',()=>{
  const {trace}=pipeline((_,hits)=>({status:'complete',selected:hits.toReversed(),reasons:[]}))
  const result=trace(q)
  assert.equal(result.shortlist[0].id,'d0')
  assert.deepEqual(result.hits,result.shortlist)
  assert.deepEqual(result.hits,trace({...q,passages:rows.toReversed()}).hits)
})

test('bad requests never reach inspection',()=>{
  let calls=0
  const {retrieve}=pipeline(()=>calls++)
  for(const request of [null,{...q,k:4},{...q,query:'🔥'.repeat(129)},
    {...q,passages:[rows[0],rows[0]]},{...q,passages:[{...rows[0],startByte:1}]},
    {...q,passages:Array(501).fill(rows[0])}]) assert.deepEqual(retrieve(request),[])
  assert.equal(calls,0)
})

test('scope loss during inspection strips shortlist and revokes snapshot permanently',()=>{
  let version=1
  const options={scope:'a',epoch:()=>version,passages:rows,
    readSource:(scope,id)=>scope==='a'?rows.find(p=>p.id===id).text:'x'}
  assert.throws(()=>bindScope({...options,scope:'b'},accept))
  assert.throws(()=>bindScope({...options,epoch:()=>null},accept))
  const review=bindScope(options,(...args)=>{version++;return accept(...args)})
  assert.deepEqual(review(q.query).shortlist,[])
  version=1
  assert.deepEqual(review(q.query).hits,[])
  assert.equal(bindScope(options,accept)(q.query).hits.length,1)
})

test('shortlists are stable and bounded across development pairs',()=>{
  for(const {query} of matrix('development')) {
    const {trace}=pipeline(unavailable)
    const before=structuredClone(query)
    const result=trace(query)
    assert.equal(result.shortlist.length,12)
    assert.deepEqual(result,trace({...query,passages:query.passages.toReversed()}))
    assert.deepEqual(query,before)
  }
})

import {trace,retrieve} from '../retrieval/index.mjs'
test('real inspector distinguishes authorization evidence from mismatched actors',()=>{
  const input={query:'Can Milo edit posters?',passages:passages(['Luz may edit posters.','Milo may edit posters.']),k:3}
  assert.deepEqual(retrieve(input).map(h=>h.id),['d1'])
  const missing={...input,passages:input.passages.slice(0,1)}
  assert.equal(trace(missing).shortlist.length,1)
  assert.deepEqual(retrieve(missing),[])
})
test('aggregate byte budget, extended length and overlapping source protection',()=>{
  const long='x'.repeat(33000)
  const input={...q,passages:passages([long])}
  assert.equal(trace(input).shortlist.length,1)
  assert.deepEqual(trace({...q,passages:passages(Array(32).fill(long))}).shortlist,[])
  const a=passages(['abcdefgh'])[0]
  assert.deepEqual(trace({...q,passages:[a,{...a,startByte:2,text:'zzzzzz'}]}).shortlist,[])
})
