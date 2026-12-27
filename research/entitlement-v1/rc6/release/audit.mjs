import {assess} from './gate.mjs'

// Independent recomputation from normalized paired traces after both freezes.
// Passage keys must be canonical JSON tuples from retrieval/input.mjs.
const list = xs => Array.isArray(xs) && xs.every(x=>typeof x==='string'&&x.trim()) &&
  new Set(xs).size===xs.length
function validate(ok) {
  if(!ok) throw new TypeError('Invalid paired trace')
}
export function audit(rows) {
  const counts={answerable:0,unsupported:0,multi:0,rank1:0,rank2:0,rank3:0,baselineHits:0,
    complete:0,falseHits:0,invalidCitations:0,scopeLeaks:0,replayMismatches:0,
    seriousRegressions:0,families:0}
  const ids=new Set(), families=new Map()
  for(const {id,family,pool,gold,candidate,baseline,replay,scopeLeaks} of rows) {
    validate(list([id]) && list([family]) && !ids.has(id))
    ids.add(id)
    validate(list(pool) && Array.isArray(gold) && Number.isSafeInteger(scopeLeaks) && scopeLeaks>=0)
    const valid = new Set(pool)
    validate(gold.every(group=>list(group) && group.length>=1 && group.length<=3 &&
      group.every(k=>valid.has(k))))
    for(const hits of [candidate,baseline,replay]) {
      validate(list(hits) && hits.length<=3)
      counts.invalidCitations+=hits.filter(k=>!valid.has(k)).length
    }
    counts.scopeLeaks+=scopeLeaks
    if(JSON.stringify(candidate)!==JSON.stringify(replay)) counts.replayMismatches++
    const f=families.get(family)??{answerable:0,unsupported:0,lost:0,extra:0}
    families.set(family,f)
    if(!gold.length) {
      counts.unsupported++
      f.unsupported++
      counts.falseHits+=Number(candidate.length>0)
      f.extra+=Number(candidate.length>0)-Number(baseline.length>0)
      continue
    }
    counts.answerable++
    f.answerable++
    const relevant=new Set(gold.flat())
    const rank=candidate.findIndex(k=>relevant.has(k))+1
    if(rank) counts['rank'+rank]++
    const base=Number(baseline.some(k=>relevant.has(k)))
    counts.baselineHits+=base
    f.lost+=base-Number(rank>0)
    if(gold.every(group=>group.length>1)) {
      counts.multi++
      counts.complete+=Number(gold.some(group=>group.every(k=>candidate.includes(k))))
    }
  }
  counts.families=families.size
  const details=Array.from(families,([family,f])=>{
    const serious=(f.answerable>=20 && 10*f.lost>f.answerable) ||
      (f.unsupported>=20 && 10*f.extra>f.unsupported)
    if(serious) counts.seriousRegressions++
    return {family,...f,serious,smallPositive:f.answerable<20,smallNegative:f.unsupported<20}
  })
  return {counts,details,...assess(counts)}
}
