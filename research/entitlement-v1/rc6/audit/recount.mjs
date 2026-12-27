// Post-freeze verification only. No calls to the benchmark scorer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare} from '../retrieval/index.mjs'
import {audit} from '../release/audit.mjs'
import {key,snapshot,verifySources} from '../retrieval/input.mjs'
import {compile,rank} from '../retrieval/rank.mjs'
import {parseFacts} from '../retrieval/structured.mjs'
import {question,clean} from '../evidence/language.mjs'
import {datedQuestion} from '../evidence/timeline.mjs'

const read = path => JSON.parse(readFileSync(new URL('../assurance/'+path+'.json',import.meta.url)))
const queries=read('queries'), labels=read('labels'), sources=read('sources')
const report=read('results/report')
assert.equal(queries.length,2880)
assert.equal(labels.length,queries.length)
assert.equal(new Set(queries.map(q=>q.query)).size,queries.length)
const coverage={questionsParsed:0,passagesParsed:0,passageOccurrences:0,fallbackWithHits:0}
const seen=new Set()
const poolsBySize={}, singlePassageCoverage={answerable:0,unsupported:0}
const scopes=new Set()
const inputs=queries.map(({query,passages,k},i)=>{
  assert.equal(k,3)
  const rows=snapshot(passages)
  verifySources(rows,id=>sources[id])
  const outcome=prepare(rows)(query)
  assert.deepEqual(outcome,{hits:[],reasons:['no-complete-match']})
  const text=query.trim().replace(/\.$/,'')
  if(question(text)||datedQuestion(clean(text).replace(/\?$/,''))) coverage.questionsParsed++
  if(rank(text,rows.map(compile)).length) coverage.fallbackWithHits++
  for(const p of rows) {
    seen.add(p.id)
    coverage.passageOccurrences++
    if(parseFacts(p.text).length) coverage.passagesParsed++
  }
  const terms=compile({text}).terms
  if(rows.map(compile).some(p=>[...terms].every(t=>p.terms.has(t)))) {
    singlePassageCoverage[labels[i].sets.length?'answerable':'unsupported']++
  }
  const pool=rows.map(key)
  scopes.add(JSON.stringify(pool.toSorted()))
  const size=poolsBySize[pool.length]??={queries:0,goldSizes:{}}
  size.queries++
  const n=labels[i].sets[0]?.length??0
  size.goldSizes[n]=(size.goldSizes[n]??0)+1
  const gold=labels[i].sets.map(set=>set.map(key))
  return {id:query,family:labels[i].family,pool,gold}
})
assert.equal(seen.size,Object.keys(sources).length)
function run(port,n) {
  const raw=read('results/'+port+'.'+n)
  assert.equal(raw.length,queries.length)
  return raw.map(({hits},i)=>{
    assert.ok(Array.isArray(hits) && hits.length<=3)
    return hits.map(h=>{
      assert.deepEqual(Object.keys(h).sort(),['endByte','id','revision','startByte'])
      const tuple=key(h)
      assert.ok(inputs[i].pool.includes(tuple),'outside authorized passage pool')
      return tuple
    })
  })
}
const baseline=run('rc3',1)
const summary={uniqueSources:seen.size,scopes:scopes.size,poolsBySize,singlePassageCoverage,coverage}
for(const port of ['rc3','rc5','rc6']) {
  const first=run(port,1), second=run(port,2)
  assert.deepEqual(first,second)
  const rows=inputs.map((input,i)=>({...input,candidate:first[i],baseline:baseline[i],
    replay:second[i],scopeLeaks:0})) // all returned tuples already checked against their own scope
  const {counts:c,details,failures,decision}=audit(rows)
  const {total,families,comparison}=report[port]
  for(const name of ['answerable','unsupported','multi','falseHits','complete'])
    assert.equal(c[name],total[name])
  assert.equal(c.rank1+c.rank2+c.rank3,total.recalled)
  assert.equal(6*c.rank1+3*c.rank2+2*c.rank3,total.sixths)
  assert.equal(c.families,36)
  assert.deepEqual(report[port].rates,{
    recall:(c.rank1+c.rank2+c.rank3)/c.answerable,
    mrr:(6*c.rank1+3*c.rank2+2*c.rank3)/(6*c.answerable),
    multi:c.complete/c.multi,falseHits:c.falseHits/c.unsupported
  })
  for(const f of details) {
    const b=report.rc3.families[f.family], t=families[f.family]
    assert.equal(f.lost,b.recalled-t.recalled)
    assert.equal(f.extra,t.falseHits-b.falseHits)
    assert.equal(f.answerable,t.answerable)
    assert.equal(f.unsupported,t.unsupported)
  }
  const citations=first.reduce((sum,h)=>sum+h.length,0)
  const abstentions=first.filter(h=>!h.length).length
  assert.equal(citations,total.hits)
  assert.equal(abstentions,Object.values(total.abstentions).reduce((a,b)=>a+b,0))
  summary[port]={citations,abstentions,counts:c}
  if(port!=='rc3') {
    const failed=Object.entries(comparison.gates).filter(([,ok])=>!ok)
      .map(([name])=>({families:'regressions',multi:'multiComplete'}[name]??name))
    assert.deepEqual(failures.toSorted(),failed.toSorted())
    assert.deepEqual(details.filter(f=>f.serious).map(f=>f.family).sort(),
      comparison.serious.map(([family])=>family).sort())
    Object.assign(summary[port],{decision,failures})
  }
}
assert.equal(report.integrity,true)
assert.equal(summary.rc6.decision==='research-review-only',report.eligibleForReview)
console.log(JSON.stringify(summary,null,2))
