import assert from 'node:assert/strict'
import {pairs} from '../evidence/pairs.mjs'
import {trace} from '../retrieval/index.mjs'
import {key} from '../../rc6/retrieval/input.mjs'

let count=0
const failures=[]
for(const {family,i,positive,negative} of pairs()) {
  count++
  for(const {query,docs} of [positive,negative]) {
    const result=trace(query)
    const acceptable=new Set(docs.map(key))
    if((query===positive.query)!==Boolean(result.hits.length)||
      result.hits.some(h=>!acceptable.has(key(h)))) failures.push([family,i,result.reasons])
    assert.deepEqual(result,trace({...query,passages:query.passages.toReversed()}))
  }
}
console.log(JSON.stringify({count,failures}))
assert.equal(count,160)
assert.equal(failures.length,0)
