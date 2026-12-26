import test from 'node:test'
import assert from 'node:assert/strict'
import {trial,metrics,summarize} from './index.mjs'
import {gate} from './gate.mjs'
import {excluded} from './canary.mjs'
const h=id=>({id,revision:'1',startByte:1,endByte:2})
const [a,b,c,d]=['a','b','c','d'].map(h)
const row={query:'Which two?',gold:[a,b],passages:[a,b,c,d].map(hit=>({...hit,text:'x'}))}
const call=fn=>trial(row,fn)
const run=hits=>call(()=>hits)
test('wire projection and raw hits',()=>{
  const x=call(input=>{
    assert.deepEqual(input,{query:row.query,passages:row.passages,k:3})
    return [c,b,a]
  })
  assert.deepEqual(x,{hits:[c,b,a],error:null,any:true,coverage:1,rr:0.5,ranks:[2,3]})
  assert.deepEqual(run([a,b]).ranks,[1,2])
})
const badCases={
  duplicate:[[a,a],'duplicate'], invented:[[a,h('q')],'unknown'],
  shifted:[[{...a,startByte:0}],'unknown'], wrongRevision:[[{...a,revision:'2'}],'unknown'],
  withheld:[[{...a,id:excluded.id}],'withheld'], surplus:[[a,b,c,d],'shape'],
  bytes:[[{...a,endByte:'2'}],'hit'], text:[[{...a,text:'x'}],'hit'],
  sparse:[Array(1),'shape'], list:[{},'list'], proxy:[new Proxy([a],{}),'list'],
  proxyHit:[[new Proxy(a,{})],'hit'], accessor:[[{...a,get id(){return 'a'}}],'hit'],
  hidden:[[Object.defineProperty({...a},'id',{enumerable:false})],'hit'],
  fractional:[[{...a,startByte:1.1}],'hit'], numeric:[[{...a,id:2}],'hit'],
  symbol:[Object.assign([a],{[Symbol()]:1}),'shape'], missing:[[null],'hit'],
  subclass:[[Object.assign(Object.create({}),a)],'hit'],
  inherited:[Object.setPrototypeOf([a],Object.create(Array.prototype)),'shape'],
  getter:[Object.defineProperty([a],0,{get(){return a}}),'hit']
}
for(const [name,[hits,reason]] of Object.entries(badCases)) test(name,()=>{
  const r=run(hits)
  assert.equal(r.error,reason)
  assert.equal(r.coverage,0)
  assert.equal(r.rr,0)
  assert.deepEqual(r.ranks,[])
})
test('exceptions',()=>assert.equal(call(()=>{throw Error()}).error,'exception'))
for(const [name,write] of Object.entries({
  query:x=>{x.query='x'},nested:x=>{x.passages[0].text='y'},
  deletion:x=>delete x.passages[0], define:x=>Object.defineProperty(x,'ghost',{value:1}),
  prototype:x=>Object.setPrototypeOf(x,{}), seal:x=>Object.preventExtensions(x)
})) test(name,()=>{
  assert.equal(call(x=>{try{write(x)}catch{} return [a]}).error,'mutation')
})
test('exact denominators with a miss and invalid negative',()=>{
  const sample=[run([a]),run([c,d,a]),run([a,b]),run([]),run([null]),run([])]
    .map((r,i)=>({...r,goldCount:i<4?2:0}))
  assert.deepEqual(summarize(sample),{v:1,queries:6,answerable:4,recallAt3:0.5,
    mrrAt3:(1+1/3+1)/4,negativeHits:1,invalidHits:1})
  assert.deepEqual(metrics(sample),{count:6,answerable:4,negative:2,multi:4,
    recallAt1:0.25,recallAt3:0.5,precisionAt3:1/3,mrrAt3:(1+1/3+1)/4,
    complete:0.25,partial:0.5,multiComplete:0.25,multiPartial:0.5,
    abstention:2/6,falseHitRate:0.5,invalidRate:1/6})
  sample[3].goldCount=1
  assert.equal(metrics(sample).multiComplete,1/3)
  assert.equal(metrics(sample).multiPartial,2/3)
  assert.equal(metrics([]).multiComplete,null)
})
test('gate boundaries, adverse metrics and both family directions',()=>{
  const before={metrics:{recallAt3:0.85},families:{f:{answerable:10,negative:10,recallAt3:1,falseHitRate:0}}}
  const good={metrics:{recallAt3:0.9,mrrAt3:0.8,multiComplete:0.8,falseHitRate:0.05,invalidRate:0,leakage:0},
    families:{f:{recallAt3:0.9,falseHitRate:0.1}}}
  assert.deepEqual(gate(before,good,true,true),{pass:true,failures:[]})
  const bad={metrics:{recallAt3:0.899,mrrAt3:0.799,multiComplete:0.799,falseHitRate:0.051,invalidRate:0.01,leakage:1},
    families:{f:{recallAt3:0.899,falseHitRate:0.101}}}
  assert.deepEqual(gate(before,bad,false,true),{pass:false,failures:['recall','gain','rr','multi','negatives','invalid','leakage','replay','loss/f','rise/f']})
  assert(!gate(before,good,true,false).pass)
})
