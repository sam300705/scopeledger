import assert from 'node:assert/strict'
import {random} from './design.mjs'
import {gate} from './gate.mjs'

export function compare(a,b,stable,isolated) {
  assert.equal(a.details.length,b.details.length)
  const pairs=a.details.map((u,index)=>{
    const v=b.details[index]
    assert(u.index===index && v.index===index && u.family===v.family && u.goldCount===v.goldCount)
    return {index,family:u.family,coverage:u.goldCount?v.coverage-u.coverage:null,
      rr:u.goldCount?v.rr-u.rr:null,falseHit:u.goldCount?null:Number(v.any)-Number(u.any),
      multi:u.goldCount>1?Number(v.coverage===1)-Number(u.coverage===1):null}
  })
  const changes={}
  for(const field of ['coverage','rr','falseHit','multi']) {
    const eligible=pairs.filter(r=>r[field]!==null)
    const blocks=Object.values(Object.groupBy(eligible,r=>r.family))
      .map(rows=>[rows.reduce((s,r)=>s+r[field],0),rows.length])
    const roll=random(510074)
    const samples=Array.from({length:1000},()=>{
      let sum=0,n=0
      for(let i=0;i<blocks.length;i++) {
        const [delta,size]=blocks[Math.floor(roll()*blocks.length)]
        sum+=delta
        n+=size
      }
      return sum/n
    }).sort((x,y)=>x-y)
    changes[field]={up:eligible.filter(r=>r[field]>0).length,down:eligible.filter(r=>r[field]<0).length,
      ties:eligible.filter(r=>!r[field]).length,delta:eligible.reduce((s,r)=>s+r[field],0)/eligible.length,
      clusters:blocks.length,interval:[samples[24],samples[974]]}
  }
  return {gate:gate(a,b,stable,isolated),changes,pairs}
}
