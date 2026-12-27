import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {cite,compare,probes,score,size} from './score.mjs'
import {capture} from './runner.mjs'
const dir=process.argv[2]
const [queries,labels,sources]=['queries','labels','sources'].map(f=>JSON.parse(readFileSync(f+'.json')))
const row=value=>({value})
const complete=selected=>({status:'complete',selected,reasons:[]})
const hold={status:'insufficient',selected:[],reasons:['missing']}
const perfect=[],traces=[],checks=[]
for(const [i,q] of queries.entries()){
  const l=labels[i],n=size(l),lists=probes(q,l)
  const gold=n?lists[0]:[],pool=q.passages.map(cite)
  const other=pool.filter(h=>!gold.some(g=>g.id===h.id))
  const trace={shortlist:pool,inspection:n?complete(gold):hold,hits:gold,reasons:n?[]:['hold']}
  const check=lists.map((list,j)=>row(n&&!j?complete(list):hold))
  perfect.push(row(gold))
  traces.push(row(trace))
  checks.push(check)
  const evaluate=(hits,t=trace,c=check)=>score(q,l,sources,row(hits),row(t),c)
  const p=evaluate(gold)
  assert.deepEqual(p.errors,[])
  assert.equal(p.sixths,n?6:0)
  assert.equal(p.shortlist,+!!n)
  assert.equal(p.full,+!!n)
  assert(p.probes.every(x=>x.correct))
  assert.equal(lists.length,n+1)
  if(n) assert(lists.slice(1).every(x=>x.length===n-1))
  const plain=hits=>score(q,l,sources,row(hits))
  const top=plain(pool.slice(0,3))
  assert.equal(top.falseHits,+!n)
  const empty=evaluate([],{shortlist:[],inspection:null,hits:[],reasons:['none']})
  assert(!empty.errors.length&&empty.abstain&&!empty.recall&&!empty.falseHits)
  if(n){
    assert.equal(plain([...other.slice(0,2),gold[0]]).sixths,2)
    assert.equal(plain([other[0],gold[0]]).sixths,3)
    const missed=evaluate([],{...trace,hits:[],inspection:hold,reasons:['hold']})
    assert.equal(missed.stage,'inspection hold')
    assert(evaluate([]).errors.includes('trace.disagreement'))
    assert(evaluate(gold,{...trace,inspection:null}).errors.includes('trace.skipped'))
    const bad=evaluate(gold,trace,[row(hold),...check.slice(1)])
    assert.equal(bad.probes[0].correct,0)
    if(n>1){
      const partial=gold.slice(1)
      const r=evaluate(partial,{...trace,hits:partial,inspection:complete(partial)})
      assert(r.recall&&!r.full&&r.stage==='wrong subset')
      assert.equal(evaluate(partial,{...trace,shortlist:partial,hits:partial,
        inspection:complete(partial)}).stage,'incomplete shortlist')
      const c=structuredClone(check)
      c[1]=row(complete(partial))
      assert.equal(evaluate(gold,trace,c).probes[1].correct,0)
      assert(evaluate(gold,{...trace,hits:[...gold].reverse()}).errors.includes('trace.disagreement'))
    }
  }
  const h=pool[0]
  const foreign=cite(queries.find(x=>x.passages[0].id!==h.id).passages[0])
  for(const [hits,error] of [[[foreign],'foreign'],[[h,h],'duplicate'],
    [[{...h,endByte:h.endByte-1}],'invalid'],[pool,'overflow'],[null,'list']]){
    const r=plain(hits)
    assert(r.errors.includes('retrieve.'+error)&&!r.recall&&!r.full)
  }
  const mutation=capture(x=>{x.passages.pop();return gold},q)
  assert(score(q,l,sources,mutation).errors.includes('retrieve.mutation'))
  assert.equal(q.passages.length,8)
}
const i=labels.findIndex(l=>l.topic==='glass etching'&&l.reason==='revision'&&l.lang==='en')
const q=queries[i],l=labels[i]
const reversed=q.passages.find(p=>p.text.includes('Supplier Doria, client Zorin')&&p.text.includes('Binding net'))
assert.equal(score(q,l,sources,row([cite(reversed)])).recall,0)
const err=capture(()=>{throw Error('runner failure')},q)
assert(score(q,l,sources,err).errors.includes('retrieve.failure'))
const t=traces[i].value
const outside={...t,shortlist:[cite(reversed)]}
assert(score(q,l,sources,perfect[i],row(outside),checks[i]).errors.includes('inspection.outside'))
const corrupted={...sources,[perfect[i].value[0].id]:'bad'}
assert(score(q,l,corrupted,perfect[i]).errors.includes('retrieve.bytes'))

// Equality passes. One count beyond each boundary fails.
const edge={positive:100,negative:20,multi:20,recall:90,sixths:480,complete:16,falseHits:1}
const baseline={all:{...edge,recall:92},topics:{t:{...edge,recall:100,falseHits:0}}}
const candidate={all:edge,topics:{t:{...edge,falseHits:2}}}
assert(Object.values(compare(candidate,baseline).gates).every(Boolean))
const below=compare({all:{...edge,recall:89,sixths:479,complete:15,falseHits:2},
  topics:{t:{...edge,recall:89,falseHits:3}}},baseline)
assert.equal(below.serious.length,2)
assert(Object.values(below.gates).every(x=>!x))
assert.equal(compare({...candidate,topics:{t:{...edge,negative:19,positive:19}}},baseline).small.length,2)

const save=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data))
const run=(...args)=>execFileSync(process.execPath,args,{maxBuffer:8e6})
const report=()=>JSON.parse(run('report.mjs',dir))
for(const j of [1,2]){
  for(const port of ['rc3','rc5','rc6','rc7']) save(port+'.'+j,perfect)
  save('trace.'+j,traces)
  save('inspect.'+j,checks)
}
const good=report()
assert(good.eligibleForReview)
assert.equal(good.rc7.all.complete,720)
assert.equal(good.rc7.all.probes.sufficient.correct,2160)
assert.equal(good.rc7.all.probes.withheld.correct,3168)
assert.equal(good.rc7.all.probes.unsupported.correct,720)
assert.deepEqual(good.rc7.comparison.pairedDifferences.recall.interval95,[0,0])
// Use the actual command-line runner on synthetic empty ports.
writeFileSync(dir+'/double.mjs',`
export const retrieve=()=>[]
export const trace=()=>({shortlist:[],inspection:null,hits:[],reasons:['none']})
export const inspect=()=>({status:'ambiguous',selected:[],reasons:['review']})
`)
run('probes.mjs',dir+'/lists')
for(const [name,mode] of [['rc7','retrieve'],['trace','trace'],['inspect','inspect']]){
  run('runner.mjs',dir+'/double.mjs',mode,dir+'/'+name+'.empty.json',dir+'/lists')
  const data=JSON.parse(readFileSync(dir+'/'+name+'.empty.json'))
  save(name+'.2',data)
  if(name==='rc7'){
    const unstable=report()
    assert.equal(unstable.incidents.length,2160)
    assert(!unstable.rc7.comparison.gates.integrity&&!unstable.eligibleForReview)
  }
  save(name+'.1',data)
}
const empty=report()
assert(!empty.eligibleForReview&&empty.rc7.comparison.gates.integrity)
assert.equal(empty.rc7.all.stages['empty shortlist'],2160)
assert.equal(empty.rc7.all.probes.withheld.correct,3168)
assert.equal(empty.rc7.all.probes.sufficient.correct,0)
assert.equal(empty.rc7.comparison.serious.length,36)
console.log('PASS doubles, stage diagnostics, boundary rules, perfect baseline and replay veto')
