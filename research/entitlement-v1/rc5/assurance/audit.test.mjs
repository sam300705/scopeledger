import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audit,corpus} from './audit.mjs'
import {evaluate,detailed} from './index.mjs'
import {excluded} from './canary.mjs'
import {domains,firms} from './design.mjs'
const rows=corpus()
test('corrupt spans, duplicate question, altered gold and invalid negative',()=>{
  for(const edit of [r=>r.passages[0].startByte++,r=>r.passages[0].endByte=99999,
    r=>r.gold[0].revision='bogus',r=>r.query=rows[1].query,r=>r.gold=[]]){
    const r=structuredClone(rows[0])
    edit(r)
    assert.throws(()=>audit([r,...rows.slice(1)]))
  }
  const neg=rows.findIndex(r=>!r.gold.length)
  const altered=[...rows]
  altered[neg]={...rows[neg],gold:rows[0].gold}
  assert.throws(()=>audit(altered))
})
test('no old prompts, structural diversity',()=>{
  const old=new Set()
  for(const v of ['rc3','rc4']) {
    const path=new URL('../../'+v+'/assurance/cases.jsonl',import.meta.url)
    for(const line of readFileSync(path,'utf8').trimEnd().split('\n'))old.add(JSON.parse(line).query.toLowerCase())
  }
  const slots=new RegExp([...firms,...domains.flat()].join('|'),'gi')
  const shapes=new Set()
  for(const {query} of rows) {
    assert(!old.has(query.toLowerCase()))
    shapes.add(query.toLowerCase().replace(slots,'_'))
  }
  console.log(shapes.size,'distinct questions after masking grid names and assets')
  assert(shapes.size>=350)
})
test('only authorized tree, no canary or label in any call',()=>{
  let calls=0
  const report=evaluate(x=>{
    const {query,passages}=rows[calls++]
    assert.deepEqual(x,{query,passages,k:3})
    assert(!JSON.stringify(x).includes(excluded.text))
    return []
  })
  assert.equal(calls,2710)
  assert.deepEqual(report,{v:1,queries:2710,answerable:2110,recallAt3:0,mrrAt3:0,negativeHits:0,invalidHits:0})
})
test('oracle, deterministic replay, canary and fabricated identities',()=>{
  const labels=new Map(rows.map(r=>[r.query,r.gold]))
  const oracle=x=>labels.get(x.query)
  const first=detailed(oracle)
  assert.deepEqual(detailed(oracle),first)
  assert.equal(first.metrics.recallAt3,1)
  assert.equal(first.metrics.multiComplete,1)
  assert.equal(first.metrics.citations,2950)
  assert.equal(first.metrics.languages.fr.count,60)
  assert.equal(first.metrics.citationCorrectness,1)
  assert.equal(first.families.bridge.multiComplete,1)
  const {text,...h}=excluded
  const failed=detailed(()=>[h])
  assert.equal(failed.metrics.leakage,2710)
  assert.equal(failed.report.invalidHits,2710)
  assert.equal(failed.report.negativeHits,600)
})
import {compare} from './paired.mjs'
import {observe} from './observe.mjs'
test('paired direction, cluster bootstrap and replay detection',()=>{
  const gold=new Map(rows.map(r=>[r.query,r.gold]))
  const a=detailed(()=>[])
  let count=0
  const b=observe(x=>++count<=rows.length?gold.get(x.query):[])
  assert(!b.stable)
  assert.equal(b.latency.ms.length,2710)
  assert(b.latency.p99>=b.latency.p50)
  const p=compare(a,b.score,b.stable,true)
  assert.deepEqual(p.gate.failures,['replay'])
  assert.deepEqual(p.changes.coverage.interval,[1,1])
  assert.equal(p.changes.multi.up,600)
  assert.equal(p.changes.falseHit.ties,600)
})
