import test from 'node:test'
import assert from 'node:assert/strict'
import {domains,random} from './design.mjs'
test('20 distinct industries and 60 unique assets',()=>{
  assert.equal(domains.length,20)
  assert.equal(new Set(domains.flat()).size,80)
})
test('repeatable, distinct streams',()=>{
  const stream=s=>Array.from({length:20},random(s))
  assert.deepEqual(stream(),stream(510073))
  assert.notDeepEqual(stream(),stream(510074))
})
import {author} from './author.mjs'
test('prompts unique and bounded, labels in distinct passage pools',()=>{
  const rows=author(),seen=new Set()
  for(const r of rows) {
    const q=r.query.normalize('NFC').toLowerCase()
    assert(q.trim() && Buffer.byteLength(q)<=512 && !seen.has(q),q)
    seen.add(q)
    assert.equal(new Set(r.texts).size,r.texts.length,q)
    assert(r.gold.length<=3 && r.gold.every(t=>r.texts.includes(t)),q)
  }
  console.log(rows.length,'cases')
})
import {excluded,withheld} from './canary.mjs'
test('excluded control and fabricated scope',()=>{
  assert(withheld({...excluded,revision:'X'}))
  assert(!author().some(r=>JSON.stringify(r).includes(excluded.text)))
})
