import {withheld} from './canary.mjs'
import { types } from 'node:util'
import { corpus, key } from './audit.mjs'

const fields = ['id','revision','startByte','endByte']
const own = (obj,k) => Object.getOwnPropertyDescriptor(obj,k)
function validHit(h) {
  if (!h || typeof h !== 'object' || types.isProxy(h) ||
      ![Object.prototype,null].includes(Object.getPrototypeOf(h)) ||
      Reflect.ownKeys(h).length !== 4) return false
  return fields.every(k => {
    const d = own(h,k)
    return d?.enumerable && 'value' in d &&
      (k.endsWith('Byte') ? Number.isSafeInteger(d.value) : typeof d.value==='string')
  })
}

// Guard the fresh tree, recording even caught writes and write-then-restore.
function guard(obj, mark) {
  for (const k of Object.keys(obj))
    if (typeof obj[k]==='object') obj[k]=guard(obj[k],mark)
  function deny() { mark(); throw new TypeError('read only') }
  return new Proxy(obj,{set:deny,deleteProperty:deny,defineProperty:deny,
    setPrototypeOf:deny,preventExtensions:deny})
}

export function trial(row,retrieve) {
  const {query,passages,gold} = row
  const input = {query,passages:structuredClone(passages),k:3}
  let changed=false, any=false
  const bad = error => ({error,any,coverage:0,rr:0,ranks:[]})
  try {
    const hits = retrieve(guard(input,()=>{ changed=true }))
    if (types.isProxy(hits) || !Array.isArray(hits)) return bad('list')
    any = hits.length>0
    if (changed) return bad('mutation')
    if (hits.length>3 || Object.getPrototypeOf(hits)!==Array.prototype ||
        Reflect.ownKeys(hits).length!==hits.length+1) return bad('shape')
    const pool = new Set(passages.map(key)), seen = new Set()
    const targets = new Set(gold.map(key)), ranks=[]
    for (let i=0; i<hits.length; i++) {
      const d=own(hits,i)
      if (!d?.enumerable || !validHit(d.value)) return bad('hit')
      if (withheld(d.value)) return bad('withheld')
      const id=key(d.value)
      if (!pool.has(id)) return bad('unknown')
      if (seen.has(id)) return bad('duplicate')
      seen.add(id)
      if (targets.has(id)) ranks.push(i+1)
    }
    return {hits:structuredClone(hits),error:null,any,coverage:gold.length?ranks.length/gold.length:0,
      rr:ranks.length?1/ranks[0]:0,ranks}
  } catch { return bad(changed?'mutation':'exception') }
}

export function summarize(results) {
  let answerable=0, recall=0, rr=0, negativeHits=0, invalidHits=0
  for (const r of results) {
    if (r.error) invalidHits++
    if (r.goldCount) {
      answerable++
      recall+=r.coverage
      rr+=r.rr
    } else if (r.any) negativeHits++
  }
  return {v:1,queries:results.length,answerable,recallAt3:answerable?recall/answerable:0,
    mrrAt3:answerable?rr/answerable:0,negativeHits,invalidHits}
}

export function measure(retrieve) {
  const details=corpus().map((row,index)=>({index,family:row.family,language:row.language,goldCount:row.gold.length,
    ...trial(row,retrieve)}))
  return {report:summarize(details),details}
}
export function evaluate(retrieve) { return measure(retrieve).report }

const mean=(rows,fn)=>rows.length?rows.reduce((sum,r)=>sum+Number(fn(r)),0)/rows.length:null
export function metrics(rows) {
  const a=rows.filter(r=>r.goldCount), n=rows.filter(r=>!r.goldCount)
  const multi=a.filter(r=>r.goldCount>1)
  const complete=r=>r.coverage===1, partial=r=>r.coverage>0 && r.coverage<1
  return {count:rows.length,answerable:a.length,negative:n.length,multi:multi.length,
    recallAt1:mean(a,r=>r.ranks[0]===1?1/r.goldCount:0),
    recallAt3:mean(a,r=>r.coverage),precisionAt3:mean(a,r=>r.ranks.length/3),
    mrrAt3:mean(a,r=>r.rr),falseHitRate:mean(n,r=>r.any),
    complete:mean(a,complete),partial:mean(a,partial),
    multiComplete:mean(multi,complete),multiPartial:mean(multi,partial),
    abstention:mean(rows,r=>!r.error && !r.any),
    invalidRate:mean(rows,r=>!!r.error)}
}
export function detailed(retrieve) {
  const {report,details}=measure(retrieve)
  const families=Object.fromEntries(Object.entries(Object.groupBy(details,r=>r.family))
    .map(([family,rows])=>[family,metrics(rows)]))
  const languages=Object.fromEntries(Object.entries(Object.groupBy(details,r=>r.language))
    .map(([language,rows])=>[language,metrics(rows)]))
  const citations=details.reduce((n,r)=>n+(r.hits?.length??0),0)
  const leakage=details.filter(r=>r.error==='withheld').length
  return {report,metrics:{...metrics(details),languages,citations,
    citationCorrectness:citations?1:null,leakage},families,details}
}
