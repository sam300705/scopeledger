import test from 'node:test'
import assert from 'node:assert/strict'
import {matrix} from './matrix.mjs'
import {snapshot} from '../../rc6/retrieval/input.mjs'

test('independent wording splits with matched near misses and fixed pool sizes',()=>{
  const seen=new Set()
  for(const split of ['development','validation']) {
    const rows=matrix(split)
    assert.equal(rows.length,64)
    for(let i=0;i<rows.length;i+=2) {
      const [yes,no]=rows.slice(i,i+2)
      assert.equal(yes.query.query,no.query.query)
      assert.ok(!seen.has(yes.query.query))
      seen.add(yes.query.query)
      assert.equal(snapshot(yes.query.passages).length,24)
      assert.equal(snapshot(no.query.passages).length,24)
      assert.equal(yes.query.passages.filter((p,j)=>p.text!==no.query.passages[j].text).length,1)
      assert.ok(yes.gold.length>=1 && yes.gold.length<=3 && !no.gold.length)
    }
  }
})
