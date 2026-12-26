import assert from 'node:assert/strict'
export function compare(old,next,isolated) {
  const a=old.metrics,b=next.metrics
  const delta=(x,y)=>Object.fromEntries(Object.keys(x).map(k=>[k,x[k]===null||y[k]===null?null:y[k]-x[k]]))
  const change=delta(a,b)
  const families=Object.fromEntries(Object.keys(old.families).map(k=>[k,delta(old.families[k],next.families[k])]))
  const failed=[]
  if(!isolated || b.invalidRate) failed.push('integrity')
  for(const k of ['recallAt1','recallAt3','precisionAt3','mrrAt3','multiComplete'])
    if(change[k]<0) failed.push(k)
  if(change.falseHitRate>0) failed.push('falseHitRate')
  if(change.recallAt3<0.05) failed.push('minimum gain')
  for(const [f,d] of Object.entries(families))
    if(d.recallAt3!==null && d.recallAt3< -0.10) failed.push(f)
  assert.equal(old.details.length,next.details.length)
  const pairs=old.details.map((r,i)=>{
    const s=next.details[i]
    assert(r.index===i && s.index===i && r.family===s.family && r.goldCount===s.goldCount)
    return {index:i,family:r.family,coverage:r.goldCount?s.coverage-r.coverage:null,
      rr:r.goldCount?s.rr-r.rr:null,falseHit:r.goldCount?null:Number(s.any)-Number(r.any)}
  })
  return {accepted:!failed.length,failed,change,families,pairs}
}
