// Independent precommitted gate. Inputs are verified paired rows. Each citation
// is a JSON tuple key. Validate original source bytes before calling.
import assert from 'node:assert/strict'

function unique(list,max) {
  return Array.isArray(list) && list.length<=max && new Set(list).size===list.length &&
    list.every(x=>typeof x==='string' && x.length>0)
}
export function score(rows) {
  const topics=new Map(), seen=new Set()
  let answerable=0,unsupported=0,recalled=0,baseline=0,sixths=0,multi=0,full=0,
      falseHits=0,integrityFailures=0,shortlistFull=0,oracleFull=0
  for(const row of rows) {
    const {id,family,pool,gold,hits,rc3,shortlist,integrity,oracle}=row
    assert.ok(typeof id==='string'&&id.trim()&&!seen.has(id))
    seen.add(id)
    assert.ok(typeof family==='string'&&family.trim())
    assert.ok(unique(pool,500)&&pool.length>0)
    assert.ok(Array.isArray(gold)&&gold.every(set=>unique(set,3)&&set.length&&set.every(k=>pool.includes(k))))
    const f=topics.get(family)??{positive:0,negative:0,lost:0,extra:0}
    topics.set(family,f)
    const valid=integrity===true && unique(hits,3)&&unique(rc3,3)&&unique(shortlist,12)&&
      [...shortlist,...rc3].every(k=>pool.includes(k)) &&
      hits.every((k,i)=>shortlist.includes(k)&&(!i||shortlist.indexOf(k)>shortlist.indexOf(hits[i-1])))
    if(!valid) integrityFailures++
    if(!gold.length) {
      unsupported++
      f.negative++
      const bad=Number(!valid||hits.length>0)
      falseHits+=bad
      f.extra+=bad-Number(Boolean(rc3?.length))
      continue
    }
    f.positive++
    answerable++
    const relevant=new Set(gold.flat())
    const rank=valid?hits.findIndex(k=>relevant.has(k))+1:0
    const base=Number(Array.isArray(rc3)&&rc3.some(k=>relevant.has(k)))
    baseline+=base
    recalled+=Number(rank>0)
    f.lost+=base-Number(rank>0)
    if(rank) sixths+=6/rank
    const complete=list=>gold.some(set=>set.every(k=>list.includes(k)))
    if(valid && complete(shortlist)) shortlistFull++
    if(oracle===true) oracleFull++
    else if(typeof oracle!=='boolean') integrityFailures++
    if(gold.every(set=>set.length>1)) {
      multi++
      if(valid&&complete(hits)) full++
    }
  }
  const serious=[],small=[]
  for(const [name,f] of topics) {
    if(f.positive<20||f.negative<20) small.push(name)
    if((f.positive>=20&&10*f.lost>f.positive)||(f.negative>=20&&10*f.extra>f.negative)) serious.push(name)
  }
  const checks={
    study:topics.size>=36 && [...topics.values()].every(f=>f.positive>=60&&f.negative>=20)&&
      multi>=720 && rows.filter(r=>r.gold.length&&r.gold.every(s=>s.length===3)).length>=144,
    recall:10*recalled>=9*answerable,
    paired:100*(baseline-recalled)<=2*answerable,
    mrr:5*sixths>=24*answerable,
    multi:5*full>=4*multi,
    unsupported:20*falseHits<=unsupported,
    families:!serious.length,
    integrity:!integrityFailures
  }
  return {decision:Object.values(checks).every(Boolean)?'research-review-only':'hold',
    checks,answerable,unsupported,recalled,baseline,sixths,multi,full,falseHits,shortlistFull,
    oracleFull,serious,small,integrityFailures}
}
