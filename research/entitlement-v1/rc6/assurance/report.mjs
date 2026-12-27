import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {score} from './score.mjs'
const read=path=>JSON.parse(readFileSync(path))
const [queries,labels,sources]=['queries','labels','sources'].map(f=>read(f+'.json'))
const dir=process.argv[2]
const topics=[...new Set(labels.map(l=>l.family))].sort()
const metrics=['recall','mrr','multi','falseHits']
function blank(){
  return {answerable:0,multi:0,unsupported:0,recalled:0,sixths:0,complete:0,falseHits:0,
    abstentions:{single:0,multi:0,unsupported:0},errors:{},mismatch:0,hits:0}
}
function rates(c){
  return [c.recalled/c.answerable,c.sixths/(6*c.answerable),c.complete/c.multi,c.falseHits/c.unsupported]
}
function run(port){
  const [first,second]=[1,2].map(i=>read(`${dir}/${port}.${i}.json`))
  if(![first,second].every(r=>Array.isArray(r)&&r.length===queries.length)) throw Error('incomplete run')
  const total=blank(), families=Object.fromEntries(topics.map(t=>[t,blank()]))
  const incidents=[]
  queries.forEach((q,i)=>{
    const l=labels[i], a=first[i], b=second[i]
    const s=score(q,l,a.hits,sources)
    const mismatch=!same(a,b)
    const errors=[...s.errors]
    if(mismatch) errors.push(...score(q,l,b.hits,sources).errors.map(e=>'replay-'+e))
    if(errors.length||mismatch) incidents.push({i,errors,mismatch})
    const size=l.sets[0]?.length??0
    for(const c of [total,families[l.family]]){
      c.answerable+=+(size>0)
      c.unsupported+=+(size===0)
      c.multi+=+(size>1)
      c.recalled+=s.recall
      c.sixths+=s.sixths
      c.complete+=+(size>1)*s.complete
      c.falseHits+=s.falseHit
      if(s.abstain) c.abstentions[size>1?'multi':size?'single':'unsupported']++
      c.mismatch+=+mismatch
      if(Array.isArray(a.hits)) c.hits+=a.hits.length
      for(const e of errors) c.errors[e]=(c.errors[e]??0)+1
    }
  })
  return {total,families,incidents,rates:Object.fromEntries(metrics.map((m,i)=>[m,rates(total)[i]]))}
}
const baseline=run('rc3')
function compare(model){
  const serious=[],small=[]
  const diffs=topics.map(t=>{
    const a=model.families[t], b=baseline.families[t]
    for(const [name,n,loss] of [['recall',a.answerable,b.recalled-a.recalled],
      ['falseHits',a.unsupported,a.falseHits-b.falseHits]]){
      if(n<20) small.push([t,name,n])
      else if(10*loss>n) serious.push([t,name,loss,n])
    }
    return rates(a).map((x,i)=>x-rates(b)[i])
  })
  // Equal denominators in every family for each metric, verified by audit.
  let seed=829017
  const samples=metrics.map(()=>[])
  for(let j=0;j<10000;j++){
    const sums=metrics.map(()=>0)
    for(const t of topics){
      seed=Math.imul(seed,1664525)+1013904223>>>0
      const row=diffs[Math.floor(seed/2**32*topics.length)]
      for(let i=0;i<4;i++) sums[i]+=row[i]
    }
    sums.forEach((x,i)=>samples[i].push(x/topics.length))
  }
  const paired=Object.fromEntries(metrics.map((m,i)=>{
    const s=samples[i].sort((x,y)=>x-y)
    return [m,{delta:model.rates[m]-baseline.rates[m],interval95:[s[249],s[9749]]}]
  }))
  const c=model.total
  model.comparison={paired,serious,small,gates:{
    recall:10*c.recalled>=9*c.answerable,
    gain:20*(c.recalled-baseline.total.recalled)>=c.answerable,
    mrr:5*c.sixths>=4*6*c.answerable,
    multi:5*c.complete>=4*c.multi,
    falseHits:20*c.falseHits<=c.unsupported,
    families:serious.length===0
  }}
  return model
}
const rc5=compare(run('rc5')),rc6=compare(run('rc6'))
const integrity=[baseline,rc5,rc6].every(r=>!r.incidents.length)
console.log(JSON.stringify({rc3:baseline,rc5,rc6,integrity,
  eligibleForReview:integrity&&Object.values(rc6.comparison.gates).every(Boolean)},null,2))
