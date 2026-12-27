import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve as rc6} from '../../rc6/retrieval/index.mjs'
import {key} from '../../rc6/retrieval/input.mjs'
import {shortlist} from '../retrieval/shortlist.mjs'
import {controls,checkRecovery} from './recovery.mjs'

test('RC6 misses all four supported paraphrases',()=>{
  assert.equal(checkRecovery(rc6).misses.length,4)
})
test('reject universal abstention and indiscriminate returns',()=>{
  assert.equal(checkRecovery(()=>[]).pass,false)
  const all=checkRecovery(q=>shortlist(q).slice(0,3))
  assert.equal(all.falseHits.length,4)
  assert.equal(all.pass,false)
})
test('positive control accepts exact gold only',()=>{
  const oracle=q=>{
    const gold=controls.find(c=>JSON.stringify(q)===JSON.stringify(c.input)).gold
    return q.passages.filter(p=>key(p)===gold).map(({text,...hit})=>hit)
  }
  assert.equal(checkRecovery(oracle).pass,true)
})
for(const {family,input,gold} of controls.filter(c=>c.gold)) {
  test(family+' reaches shortlist across 24 passages in either order',()=>{
    const noise=Array.from({length:16},(_,i)=>({id:'extra'+i,revision:'1',text:'Cobalt memo.',startByte:0,endByte:12}))
    const q={...input,passages:[...noise,...input.passages]}
    const hits=shortlist(q)
    assert.ok(hits.length<=12)
    assert.ok(hits.slice(0,3).some(h=>key(h)===gold))
    assert.deepEqual(shortlist({...q,passages:q.passages.toReversed()}),hits)
  })
}
