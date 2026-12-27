import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {prepare} from '../retrieval/index.mjs'
import {rows} from '../tests/fixtures.mjs'

const ps=rows(Array.from({length:500},(_,i)=>'Studio'+i+' may deliver tiles to Ada.'))
const start=performance.now()
const review=prepare(ps)
const indexed=performance.now()
const query=i=>'May Studio'+i+' deliver tiles to Ada?'
assert.equal(review(query(499)).hits[0]?.id,'doc-499')
const first=performance.now()
const samples=[]
for(let i=0;i<100;i++) {
  const t=performance.now()
  const hits=review(query(i*5)).hits
  samples.push(performance.now()-t)
  assert.deepEqual(hits.map(h=>h.id),['doc-'+i*5])
}
assert.deepEqual(review(query(501)).hits,[])
samples.sort((a,b)=>a-b)
console.log(JSON.stringify({node:process.version,passages:ps.length,
  indexMs:indexed-start,firstQueryMs:first-indexed,coldTotalMs:first-start,
  warmQueries:samples.length,p50Ms:samples[49],p95Ms:samples[94],
  processTreePeakKiB:process.resourceUsage().maxRSS},(_k,v)=>typeof v==='number'?+v.toFixed(3):v,2))
