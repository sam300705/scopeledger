import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {compare,score,size} from './score.mjs'
const dir=process.argv[2]
const read=f=>JSON.parse(readFileSync(f+'.json'))
const [queries,labels,sources]=['queries','labels','sources'].map(read)
const incidents=[]
function pair(name){
  const [a,b]=[1,2].map(i=>read(dir+'/'+name+'.'+i))
  if(![a,b].every(rows=>Array.isArray(rows)&&rows.length===queries.length)) throw Error('missing '+name)
  a.forEach((row,i)=>{if(!same(row,b[i])) incidents.push({name,i,error:'replay'})})
  return a
}
const trace=pair('trace'),inspect=pair('inspect')
function count(obj,key){obj[key]=(obj[key]??0)+1}
function tally(x,n,r){
  for(const [key,value] of Object.entries({positive:+!!n,negative:+!n,multi:+(n>1),
    complete:n>1?r.full:0,full:r.full,recall:r.recall,sixths:r.sixths,falseHits:r.falseHits,
    citations:r.citations,abstain:r.abstain,positiveAbstain:n?r.abstain:0})){
    x[key]=(x[key]??0)+value
  }
  if(n) count(x.rank??={},r.rank)
  if(r.probes){
    x.shortlistFull=(x.shortlistFull??0)+r.shortlist
    x.nonempty=(x.nonempty??0)+r.shortlisted
    count(x.stages??={},r.stage)
    count(x.inspection??={},r.status)
    if(r.shortlist) count(x.onCovered??={},r.status)
    for(const {type,status,correct} of r.probes){
      const p=(x.probes??={})[type]??={correct:0,total:0,outcomes:{}}
      p.total++
      p.correct+=correct
      count(p.outcomes,status)
    }
  }
}
const ratio=(a,b)=>b?a/b:null
function rates(x){
  return {recall:ratio(x.recall,x.positive),mrr:ratio(x.sixths,6*x.positive),
    multi:ratio(x.complete,x.multi),falseHits:ratio(x.falseHits,x.negative),
    ...(x.probes?{shortlistCoverage:ratio(x.shortlistFull,x.positive)}:{})}
}
function summarize(name){
  const raw=pair(name),out={all:{},topics:{},languages:{},evidence:{},reasons:{}}
  queries.forEach((q,i)=>{
    const l=labels[i],n=size(l)
    const args=[q,l,sources,raw[i]]
    if(name==='rc7') args.push(trace[i],inspect[i])
    const r=score(...args)
    if(r.errors.length) incidents.push({name,i,errors:r.errors})
    for(const group of [out.all,out.topics[l.topic]??={},out.languages[l.lang]??={},
      out.evidence[n]??={},out.reasons[l.reason]??={}]) tally(group,n,r)
  })
  for(const group of [out.all,...[out.topics,out.languages,out.evidence,out.reasons].flatMap(Object.values)]){
    group.rates=rates(group)
  }
  return out
}
const rc3=summarize('rc3')
function paired(model){
  // Each topic has identical denominators for each endpoint, so averaging
  // within-topic differences exactly implements whole-topic resampling.
  const keys=['recall','mrr','multi','falseHits']
  const deltas=Object.entries(model.topics).map(([t,x])=>{
    const y=rc3.topics[t]
    if(x.positive!==60||x.multi!==20||x.negative!==20) throw Error('topic composition')
    return keys.map(k=>x.rates[k]-y.rates[k])
  })
  const samples=keys.map(()=>[])
  let seed=77004
  for(let b=0;b<10000;b++){
    const sums=keys.map(()=>0)
    for(let i=0;i<deltas.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const row=deltas[Math.floor(seed/2**32*deltas.length)]
      for(let j=0;j<keys.length;j++) sums[j]+=row[j]
    }
    sums.forEach((s,j)=>samples[j].push(s/deltas.length))
  }
  return Object.fromEntries(keys.map((k,j)=>{
    const sorted=samples[j].sort((a,b)=>a-b)
    return [k,{difference:model.all.rates[k]-rc3.all.rates[k],interval95:[sorted[249],sorted[9749]]}]
  }))
}
const report={rc3,incidents}
for(const name of ['rc5','rc6','rc7']){
  const model=report[name]=summarize(name)
  model.comparison={...compare(model,rc3),pairedDifferences:paired(model)}
}
const gates=report.rc7.comparison.gates
gates.integrity=incidents.length===0
report.eligibleForReview=Object.values(gates).every(Boolean)
console.log(JSON.stringify(report,null,2))
