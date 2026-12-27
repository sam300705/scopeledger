// Post-freeze check. No partner code imports or model calls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {score} from '../release/score.mjs'
process.chdir(fileURLToPath(new URL('../assurance/',import.meta.url)))
const read=name=>JSON.parse(readFileSync(name+'.json'))
const queries=read('queries'), labels=read('labels'), sources=read('sources')
const ports=['rc3','rc5','rc6','rc7']
const runs={}
for(const name of [...ports,'trace','inspect','composed']){
  const path=(name==='composed'?'diagnostic':'results')+'/'+name
  assert(readFileSync(path+'.1.json').equals(readFileSync(path+'.2.json')))
  runs[name]=read(path+'.1')
  assert.equal(runs[name].length,2880)
}
assert.equal(queries.length,2880)
assert.equal(labels.length,2880)
function unpack(record){
  assert.deepEqual(Object.keys(record),['value']) // no failure or observed mutation
  return record.value
}
const key=h=>JSON.stringify([h.id,h.revision,h.startByte,h.endByte])
const groups={}, pools=new Map(), rows=[]
const totals=Object.fromEntries(ports.map(name=>[name,{recall:0,sixths:0,complete:0,falseHits:0,citations:0}]))
for(const [i,q] of queries.entries()){
  const {topic,lang,sets}=labels[i]
  const pool=q.passages.map(key)
  assert.equal(pool.length,8)
  assert.equal(new Set(pool).size,8)
  for(const p of q.passages){
    const bytes=Buffer.from(sources[p.id])
    assert(Number.isSafeInteger(p.startByte)&&Number.isSafeInteger(p.endByte))
    assert(p.startByte>=0&&p.startByte<p.endByte&&p.endByte<=bytes.length)
    assert(bytes.subarray(p.startByte,p.endByte).equals(Buffer.from(p.text)))
  }
  const keys=(list,max=3)=>{
    const keys=list.map(key)
    assert(keys.length<=max&&new Set(keys).size===keys.length&&keys.every(k=>pool.includes(k)))
    return keys
  }
  assert(sets.length<=1)
  const gold=sets.map(set=>keys(set))
  const required=gold[0]??[], n=required.length
  const signature=JSON.stringify(q.passages)
  if(!pools.has(signature)) pools.set(signature,[])
  pools.get(signature).push([n,Buffer.byteLength(q.query)])
  const full=list=>n>0&&required.every(k=>list.includes(k))
  const rank=list=>list.findIndex(k=>required.includes(k))+1
  const result={}
  for(const name of ports){
    const list=result[name]=keys(unpack(runs[name][i]))
    const r=rank(list), t=totals[name]
    t.citations+=list.length
    t.recall+=Number(r>0)
    t.sixths+=r?6/r:0
    t.complete+=Number(n>1&&full(list))
    t.falseHits+=Number(!n&&list.length>0)
  }
  const {rc3,rc7:hits}=result
  const trace=unpack(runs.trace[i]), shortlist=keys(trace.shortlist,12)
  assert.deepEqual(keys(trace.hits),hits)
  assert.equal(shortlist.length,8)
  const declined=(inspection,reason)=>{
    assert.deepEqual(inspection,{status:'insufficient',selected:[],reasons:[reason]})
    return false
  }
  declined(trace.inspection,'UNSUPPORTED_QUERY')
  assert.deepEqual(trace.reasons,trace.inspection.reasons)
  assert.deepEqual(hits,[])
  const direct={}
  for(const stage of ['inspect','composed']){
    const probes=runs[stage][i]
    assert.equal(probes.length,1+n)
    direct[stage]=declined(unpack(probes[0]),'UNSUPPORTED_QUERY')
    for(const p of probes.slice(1)) declined(unpack(p),n===1?'NO_HITS':'UNSUPPORTED_QUERY')
  }
  rows.push({id:String(i),family:topic,pool,gold,hits,rc3,shortlist,integrity:true,oracle:direct.inspect})
  const values={cases:1,positive:n>0,negative:!n,multi:n>1,shortlistFull:full(shortlist),
    top3Any:rank(shortlist.slice(0,3))>0,top3Full:full(shortlist.slice(0,3)),
    partnerFull:direct.inspect,composedFull:direct.composed,withheld:n,
    rc3Recall:rank(rc3)>0,rc3Sixths:rank(rc3)?6/rank(rc3):0,
    rc3Multi:n>1&&full(rc3),rc3False:!n&&rc3.length>0,
    recall:rank(hits)>0,complete:full(hits),falseHits:!n&&hits.length>0}
  for(const group of ['all','language/'+lang,'family/'+topic,'size/'+n]){
    const g=groups[group]??={}
    for(const [k,v] of Object.entries(values)) g[k]=(g[k]??0)+Number(v)
  }
}
assert.equal(pools.size,720)
for(const group of pools.values()){
  assert.equal(new Set(group.map(x=>x[1])).size,1)
  assert.deepEqual(group.map(x=>x[0]).sort().slice(0,3),[0,1,1])
  assert.equal(group.length,4)
  assert(Math.max(...group.map(x=>x[0]))>=2)
}
const decision=score(rows)
const report=read('results/report')
for(const port of ports) for(const [key,count] of Object.entries(totals[port]))
  assert.equal(count,report[port].all[key],port+' '+key)
assert.equal(report.incidents.length,0)
assert.equal(report.eligibleForReview,decision.decision==='research-review-only')
// Independent integer resampling for this all-empty candidate. Keep matched topics intact.
const topics=Object.keys(groups).filter(k=>k.startsWith('family/')).map(k=>groups[k])
const intervals={}
let seed=77004
const samples=Array.from({length:10000},()=>{
  const sum=[0,0,0,0]
  for(let j=0;j<topics.length;j++){
    seed=(1664525*seed+1013904223)>>>0
    const t=topics[Math.floor(seed*topics.length/2**32)]
    assert(t.positive===60&&t.negative===20&&t.multi===20)
    sum[0]-=t.rc3Recall
    sum[1]-=t.rc3Sixths
    sum[2]-=t.rc3Multi
    sum[3]-=t.rc3False
  }
  return sum
})
for(const [j,k] of ['recall','mrr','multi','falseHits'].entries()){
  const sorted=samples.map(s=>s[j]/[2160,12960,720,720][j]).sort((a,b)=>a-b)
  const pair=intervals[k]=[sorted[249],sorted[9749]]
  pair.forEach((v,i)=>assert(Math.abs(v-report.rc7.comparison.pairedDifferences[k].interval95[i])<1e-12))
}
console.log(JSON.stringify({decision,totals,intervals,groups},null,2))
