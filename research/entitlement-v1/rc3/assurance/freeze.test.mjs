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
  assert.equal(calls,330)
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
  assert.deepEqual(evaluate(()=>[null,null]),{v:1,queries:330,answerable:270,
    recallAt3:0,mrrAt3:0,invalidHits:330,negativeHits:60})
})
