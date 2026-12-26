import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {corpus,key} from './audit.mjs'
const read=name=>JSON.parse(readFileSync('raw/'+name+'.json'))
const names=['rc3','rc4','rank','explore','rc5']
const scores=names.map(n=>read(n).score)
const summary=names.map((n,j)=>{
  const {p50,p95,p99}=read(n+'.time')
  const {metrics:m}=scores[j]
  return [n,m.recallAt1,m.recallAt3,m.precisionAt3,m.mrrAt3,m.multiComplete,m.falseHitRate,m.abstention,m.invalidRate,p50,p95,p99]
})
const cases=corpus().map((r,i)=>{
  const rank=(list,p)=>list.findIndex(h=>key(h)===key(p))+1
  return {i,f:r.family,d:r.domain,l:r.language,q:r.query,depth:r.gold.length,
    outcomes:scores.map(s=>{
      const t=s.details[i]
      return [t.coverage,t.rr,t.any,t.error]
    }),
    lines:r.passages.map(p=>[p.text,[p.id,p.revision,p.startByte,p.endByte],!!rank(r.gold,p),
      scores.map(s=>rank(s.details[i].hits??[],p)),r.sources[p.id+'/'+p.revision]])}
})
const data=JSON.stringify({summary,cases,names}).replaceAll('<','\\u003c')
const output=readFileSync('view.html','utf8').replace('/*DATA*/',()=>data)
if(process.argv.includes('--write'))writeFileSync('report.html',output)
else assert(readFileSync('report.html','utf8')===output)
