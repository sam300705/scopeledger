import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {prepare} from '../retrieval/pipeline.mjs'
import {inspect} from '../retrieval/inspection.mjs'
import {shortlist as lexical} from '../retrieval/lexical.mjs'
import {shortlist} from '../retrieval/shortlist.mjs'
import {passages} from '../tests/matrix.mjs'

const ps=passages(Array.from({length:500},(_,i)=>'Studio'+i+' may send files to Bea.'))
const query=i=>'Can Studio'+i+' send files to Bea?'
const t0=performance.now()
const run=prepare(ps,inspect)
const indexed=performance.now()
assert.deepEqual(run(query(499)).hits.map(h=>h.id),['d499'])
const first=performance.now()
const time=(n,fn)=>{
  const samples=[]
  for(let i=0;i<n;i++) {
    const start=performance.now()
    fn(i)
    samples.push(performance.now()-start)
  }
  samples.sort((a,b)=>a-b)
  return {samples:n,p50:samples[Math.ceil(n*.50)-1],p95:samples[Math.ceil(n*.95)-1]}
}
const warm=time(100,i=>assert.deepEqual(run(query(i*5)).hits.map(h=>h.id),['d'+i*5]))
assert.equal(run(query(501)).hits.length,0)
function fresh(fn) {
  let covered=0
  const times=time(30,i=>{
    const id=i*15
    const hits=fn({query:query(id),passages:ps,k:3})
    if(hits.some(h=>h.id==='d'+id)) covered++
  })
  return {...times,covered}
}
console.log(JSON.stringify({node:process.version,passages:ps.length,indexMs:indexed-t0,
  firstMs:first-indexed,coldMs:first-t0,warmMs:warm,
  freshLexicalMs:fresh(lexical),freshHybridMs:fresh(shortlist),
  peakRSSKiB:process.resourceUsage().maxRSS},(_,v)=>typeof v==='number'?+v.toFixed(2):v,2))
