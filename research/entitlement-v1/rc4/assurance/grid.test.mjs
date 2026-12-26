import test from 'node:test'
import assert from 'node:assert/strict'
import {grid} from './scenarios.mjs'
test('distinct prompts and unambiguous authored labels',()=>{
  const rows=grid()
  assert(rows.length>=32)
  assert.equal(new Set(rows.map(r=>r.query.normalize('NFC').toLowerCase())).size,rows.length)
  for(const {query,gold,texts} of rows) {
    assert(Buffer.byteLength(query)<=512)
    assert.equal(new Set(texts).size,texts.length,query)
    assert(gold.every(g=>texts.includes(g)) && gold.length<=3)
  }
})
