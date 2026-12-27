import test from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,verifySources,validateQuery} from '../retrieval/input.mjs'
const p = {id:'e',revision:'one',text:'🔥',startByte:2,endByte:6}

test('exact byte offsets and revision lookup',()=>{
  const rows = snapshot([p])
  verifySources(rows,(id,rev)=>id==='e' && rev==='one' ? 'é🔥' : null)
  for(const s of ['é🦋','x🔥','🔥é',undefined]) assert.throws(()=>verifySources(rows,()=>s))
  assert.throws(()=>{rows[0].text='replace'})
})
test('limits, duplicate keys, Unicode, shape and bad offsets',()=>{
  for(const patch of [{text:'\ud800'},{id:''},{startByte:-1},{endByte:4},
    {revision:null},{tenant:'x'},{text:'a'.repeat(32769),endByte:32771}])
    assert.throws(()=>snapshot([{...p,...patch}]))
  for(const invalid of [[],null,[p,p],Array(501).fill(p)]) assert.throws(()=>snapshot(invalid))
  for(const q of [' ','\0',null,'x'.repeat(2049)]) assert.throws(()=>validateQuery(q))
})
test('reject accessors without invoking them',()=>{
  let called=false
  assert.throws(()=>snapshot([{...p,get text(){called=true;return p.text}}]))
  assert.equal(called,false)
  assert.throws(()=>validateQuery('🔥'.repeat(129)))
})
