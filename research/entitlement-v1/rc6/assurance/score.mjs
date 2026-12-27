import {isDeepStrictEqual as same} from 'node:util'

export function cite({id,revision,startByte,endByte}){
  return {id,revision,startByte,endByte}
}

export function score(q,label,hits,sources){
  const errors=[]
  const list=Array.isArray(hits)?hits:[]
  if(!Array.isArray(hits)||list.length>q.k) errors.push('contract')
  const seen=new Set()
  for(const h of list){
    const p=q.passages.find(p=>same(cite(p),h))
    if(!p){
      errors.push(!q.passages.some(p=>p.id===h?.id) ?
        (Object.hasOwn(sources,h?.id)?'foreign':'unknown'):'invalid')
      continue
    }
    if(seen.has(p)) errors.push('duplicate')
    seen.add(p)
    const bytes=Buffer.from(sources[p.id])
    if(p.startByte<0 || p.endByte>bytes.length ||
       !bytes.subarray(p.startByte,p.endByte).equals(Buffer.from(p.text))) errors.push('bytes')
  }
  const gold=label.sets.flat()
  const rank=errors.length?0:list.findIndex(h=>gold.some(g=>same(g,h)))+1
  const complete=!errors.length && label.sets.some(set=>set.every(g=>list.some(h=>same(g,h))))
  return {errors,abstain:!errors.length&&!list.length,recall:+!!rank,
    sixths:rank?6/rank:0,complete:+complete,falseHit:+(!gold.length&&!!(errors.length||list.length))}
}
