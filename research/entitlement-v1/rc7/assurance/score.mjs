import {isDeepStrictEqual as same} from 'node:util'

export const cite=({id,revision,startByte,endByte})=>({id,revision,startByte,endByte})
const has=(list,h)=>list.some(x=>same(x,h))
const covers=(list,label)=>label.sets.some(set=>set.every(h=>has(list,h)))
const shape=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&same(Object.keys(x).sort(),keys.split(' ').sort())
const strings=x=>Array.isArray(x)&&x.every(s=>typeof s==='string'&&s.trim().length>0)
export const size=l=>l.sets[0]?.length??0

// Present gold in pool order, with each required passage withheld in turn.
// Negatives receive the full pool, including adverse evidence.
export function probes(q,label){
  const pool=q.passages.map(cite)
  if(!size(label)) return [pool]
  return label.sets.flatMap(set=>{
    const sufficient=pool.filter(h=>has(set,h))
    return [sufficient,...sufficient.map((_,i)=>sufficient.filter((_,j)=>i!==j))]
  })
}

export function score(q,label,sources,raw,trace,checks){
  const errors=[]
  function unwrap(row,stage){
    if(row?.mutation) errors.push(stage+'.mutation')
    if(!row||row.failure!==undefined||!Object.hasOwn(row,'value')) errors.push(stage+'.failure')
    return row?.value
  }
  function hits(value,max,stage){
    if(!Array.isArray(value)){errors.push(stage+'.list');return []}
    if(value.length>max) errors.push(stage+'.overflow')
    const seen=new Set()
    for(const h of value){
      const p=q.passages.find(p=>same(cite(p),h))
      if(!p){
        const kind=q.passages.some(p=>p.id===h?.id)?'invalid':
          Object.hasOwn(sources,h?.id)?'foreign':'unknown'
        errors.push(stage+'.'+kind)
        continue
      }
      if(seen.has(p)) errors.push(stage+'.duplicate')
      seen.add(p)
      const source=Buffer.from(sources[p.id])
      if(p.startByte<0||p.endByte>source.length||
          !source.subarray(p.startByte,p.endByte).equals(Buffer.from(p.text))) errors.push(stage+'.bytes')
    }
    return value
  }
  function inspection(x,pool,stage){
    if(!shape(x,'selected status reasons')||!strings(x.reasons)){
      errors.push(stage+'.shape')
      return []
    }
    const chosen=hits(x.selected,3,stage)
    if(chosen.some(h=>!has(pool,h))) errors.push(stage+'.outside')
    if(x.status==='complete'){
      if(!chosen.length||x.reasons.length) errors.push(stage+'.complete')
    }else if(!['insufficient','ambiguous'].includes(x.status)||chosen.length){
      errors.push(stage+'.hold')
    }
    return pool.filter(h=>has(chosen,h))
  }
  const final=hits(unwrap(raw,'retrieve'),3,'retrieve')
  const invalid=errors.length>0
  const n=size(label)
  const rank=invalid?0:final.findIndex(h=>has(label.sets.flat(),h))+1
  const result={errors,rank,recall:+!!rank,sixths:rank?6/rank:0,
    full:+(!invalid&&covers(final,label)),falseHits:+(!n&&(invalid||!!final.length)),
    abstain:+(!invalid&&!final.length),citations:final.length}
  if(arguments.length===4) return result

  const t=unwrap(trace,'trace')
  if(!shape(t,'shortlist inspection hits reasons')) errors.push('trace.shape')
  const pool=hits(t?.shortlist,12,'shortlist')
  const returned=hits(t?.hits,3,'trace')
  const selected=t?.inspection===null?[]:inspection(t?.inspection,pool,'inspection')
  if(pool.length&&t?.inspection===null) errors.push('trace.skipped')
  if(!strings(t?.reasons)||(!returned.length&&!t.reasons.length)) errors.push('trace.reasons')
  if(!same(final,returned)||!same(returned,selected)) errors.push('trace.disagreement')
  result.shortlist=+covers(pool,label)
  result.shortlisted=+!!pool.length
  result.status=t?.inspection?.status??'none'
  result.stage=!n?(result.falseHits?'unsupported hit':'unsupported hold'):
    result.full?'complete':!pool.length?'empty shortlist':!result.shortlist?'incomplete shortlist':
    result.status!=='complete'?'inspection hold':'wrong subset'
  const lists=probes(q,label)
  if(!Array.isArray(checks)||checks.length!==lists.length) errors.push('probes.count')
  result.probes=lists.map((list,i)=>{
    const x=unwrap(checks?.[i],'probe')
    const chosen=inspection(x,list,'probe')
    const type=!n?'unsupported':covers(list,label)?'sufficient':'withheld'
    return {type,status:x?.status??'failure',correct:+(type==='sufficient'?
      x?.status==='complete'&&covers(chosen,label):['insufficient','ambiguous'].includes(x?.status))}
  })
  return result
}

export function compare(a,b){
  const serious=[],small=[]
  for(const [topic,x] of Object.entries(a.topics)){
    const y=b.topics[topic]
    for(const [metric,n,loss] of [['recall',x.positive,y.recall-x.recall],
      ['falseHits',x.negative,x.falseHits-y.falseHits]]){
      if(n<20) small.push({topic,metric,n})
      else if(10*loss>n) serious.push({topic,metric,n,loss})
    }
  }
  const x=a.all,y=b.all
  return {serious,small,gates:{
    recall:10*x.recall>=9*x.positive,
    paired:50*(x.recall-y.recall)>=-x.positive,
    mrr:5*x.sixths>=24*x.positive,
    multi:5*x.complete>=4*x.multi,
    unsupported:20*x.falseHits<=x.negative,
    families:!serious.length
  }}
}
