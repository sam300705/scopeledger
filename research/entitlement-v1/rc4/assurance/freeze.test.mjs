import test from 'node:test'
import assert from 'node:assert/strict'
import { corpus,audit,key } from './audit.mjs'
import { trial, summarize, evaluate } from './index.mjs'
const rows=corpus(), row=rows[0], [g]=row.gold
const others=row.passages.filter(p=>key(p)!==key(g)).map(({text,...h})=>h)
test('audit duplicate and corrupt boundaries',()=>{
  assert.throws(()=>audit([row,...rows]))
  const copy=structuredClone(rows)
  copy[0].passages[0].startByte++
  assert.throws(()=>audit(copy))
})
test('isolation across every callback',()=>{
  const excluded={...row.passages[0],id:'withheld',text:'CANARY_994'}
  let calls=0
  const report=evaluate(input=>{
    const r=rows[calls++]
    const scoped=[excluded,...r.passages].filter(p=>p.id!=='withheld')
    assert.deepEqual(input,{query:r.query,passages:scoped,k:3})
    assert(!JSON.stringify(input).includes(excluded.text))
    return []
  })
  assert.equal(calls,716)
  assert.equal(report.invalidHits,0)
  assert(trial(row,()=>[{...g,id:excluded.id}]).error)
})
test('half coverage at rank two, full rank three, miss and false positive',()=>{
  const joint=rows.find(r=>r.gold.length===2)
  const wrong=joint.passages.find(p=>!joint.gold.some(h=>key(h)===key(p)))
  const {text,...h}=wrong
  const {text:ignored,...negative}=rows.at(-1).passages[0]
  const run=(r,list)=>({goldCount:r.gold.length,...trial(r,()=>list)})
  assert.deepEqual(summarize([run(joint,[h,joint.gold[0]]),run(row,[...others.slice(0,2),g]),
    run(row,[]),run(rows.at(-1),[negative])]),
    {v:1,queries:4,answerable:3,recallAt3:0.5,mrrAt3:(1/2+1/3)/3,negativeHits:1,invalidHits:0})
})
for (const [name,fn] of Object.entries({
  duplicate:()=>[g,g], fabricated:()=>[{...g,id:'fake'}], revision:()=>[{...g,revision:'99'}],
  range:()=>[{...g,endByte:1e9}], type:()=>[{...g,startByte:String(g.startByte)}],
  extra:()=>[{...g,text:'extra'}], excess:()=>[g,...others.slice(0,3)],
  malformed:()=>null, sparse:()=>Array(1), exception:()=>{throw Error()},
  mutation:x=>{x.k=2;return [g]}, hidden:x=>{try{x.passages[0].text=''}catch{}return [g]},
  splice:x=>x.passages.pop(), accessor:()=>[{...g,get id(){return 'terms'}}],
  proxy:()=>new Proxy([g],{}), partial:()=>[g,null]
})) test(name,()=>{
  const r=trial(row,fn)
  assert(r.error)
  assert.equal(r.coverage,0)
  assert.equal(r.rr,0)
})
test('one failure per invalid query',()=>{
  assert.deepEqual(evaluate(()=>[null,null]),{v:1,queries:716,answerable:524,
    recallAt3:0,mrrAt3:0,invalidHits:716,negativeHits:192})
})
import {metrics,detailed} from './index.mjs'
test('fractional metrics, miss, invalid, negative, full and partial',()=>{
  const examples=[
    {goldCount:2,ranks:[1],coverage:0.5,rr:1},
    {goldCount:1,ranks:[2],coverage:1,rr:0.5},
    {goldCount:1,ranks:[],coverage:0,rr:0,error:'hit'},
    {goldCount:0,any:true},{goldCount:0,any:false}]
  assert.deepEqual(metrics(examples),{count:5,answerable:3,negative:2,multi:1,
    recallAt1:1/6,recallAt3:0.5,precisionAt3:2/9,mrrAt3:0.5,falseHitRate:0.5,
    complete:1/3,partial:1/3,multiComplete:0,multiPartial:1,invalidRate:0.2})
})
test('perfect ranking and abstention controls',()=>{
  const oracle=new Map(rows.map(r=>[r.query,r.gold]))
  const score=detailed(x=>oracle.get(x.query))
  assert.equal(score.metrics.multiComplete,1)
  assert.equal(score.metrics.recallAt3,1)
  assert.equal(score.metrics.mrrAt3,1)
  assert.equal(score.metrics.falseHitRate,0)
  assert.equal(score.families.missingParty.recallAt3,null)
  assert.equal(score.families.chain.precisionAt3,1)
  assert.equal(score.details[0].hits.length,1)
  assert.equal(detailed(()=>[]).metrics.complete,0)
})
import {compare} from './compare.mjs'
test('replacement gate and matched comparisons',()=>{
  const blank=detailed(()=>[])
  const labels=new Map(rows.map(r=>[r.query,r.gold]))
  const perfect=detailed(x=>labels.get(x.query))
  assert(compare(blank,perfect,true).accepted)
  assert(!compare(blank,perfect,false).accepted)
  assert(!compare(perfect,perfect,true).accepted)
  assert(compare(perfect,blank,true).failed.includes('chain'))
})
