import assert from 'node:assert/strict'
import {pairs} from '../evidence/pairs.mjs'
import {retrieve} from '../retrieval/index.mjs'
import {key} from '../retrieval/input.mjs'

const stats={pairs:0,adapted:0,positiveMisses:0,negativeHits:0}
for(const {family,i,positive,negative} of pairs()) {
  stats.pairs++
  const [yes]=positive
  const [no,selected]=negative
  // Some inspector tests deliberately withhold hits but leave the full pool
  // visible. Only for identical pools, remove the absent facts from retrieval.
  let absent=no
  if(JSON.stringify(yes)===JSON.stringify(no)) {
    const keep=new Set(selected.map(key))
    absent={...no,passages:no.passages.filter(p=>keep.has(key(p)))}
    stats.adapted++
  }
  for(const [q,expected] of [[yes,true],[absent,false]]) {
    const hits=retrieve(q)
    assert.deepEqual(retrieve({...q,passages:q.passages.toReversed()}),hits)
    if(Boolean(hits.length)!==expected) {
      console.error(family,i,expected?'miss':'false hit')
      stats[expected?'positiveMisses':'negativeHits']++
    }
  }
}
console.log(JSON.stringify(stats))
assert.equal(stats.pairs,160)
assert.equal(stats.positiveMisses+stats.negativeHits,0)
