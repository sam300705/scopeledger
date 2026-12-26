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
