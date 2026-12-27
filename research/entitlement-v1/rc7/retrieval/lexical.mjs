// Development candidate generation only. A shortlist is never a verified answer.
import {snapshot,validateQuery,key} from '../../rc6/retrieval/input.mjs'

const stop=new Set('a an and the how many much in of is was were has does do what by to for at are from'.split(' '))
export function features(text) {
  const words=new Set((text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[])
    .filter(w=>!stop.has(w)))
  const grams=new Set()
  for(const word of words) {
    const chars=Array.from(' '+word+' ')
    for(let i=2;i<chars.length;i++) grams.add(chars.slice(i-2,i+1).join(''))
  }
  return {words,grams}
}

export function similarity(a,b) {
  let shared=0
  for(const token of a) if(b.has(token)) shared++
  return shared/Math.sqrt(a.size*b.size || 1)
}

export function shortlist({query,passages,k}) {
  if(k!==3) return []
  validateQuery(query)
  const q=features(query)
  return snapshot(passages).map(({text,...hit})=>{
    const p=features(text)
    const score=0.65*similarity(q.words,p.words)+0.35*similarity(q.grams,p.grams)
    return {hit,score,id:key(hit)}
  }).filter(row=>row.score>0)
    .sort((a,b)=>b.score-a.score || (a.id<b.id?-1:1))
    .slice(0,12).map(row=>row.hit)
}
