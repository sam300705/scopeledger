import {performance} from 'node:perf_hooks';
import {engine} from '../retrieval/index.mjs';
import {shutdown} from '../retrieval/embeddings.mjs';
import {corpus} from '../../rc4/assurance/audit.mjs';
import assert from 'node:assert/strict';
const data=corpus().map(({query,passages})=>({query,passages,k:3}));
const e=engine('captain-profiling');
function measure(rows,label){
 const start=performance.now(),times=[];
 const outputs=rows.map(q=>{
   const t=performance.now(),out=e.retrieve(q);
   times.push(performance.now()-t);return out;
 });
 const total=performance.now()-start;
 times.sort((a,b)=>a-b);
 console.log({label,n:rows.length,totalMs:Math.round(total),medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)],
   cachedVectors:e.count(),nodePeakKiB:process.resourceUsage().maxRSS});
 return outputs;
}
const base=measure(data,'cold');
assert.deepEqual(measure(data,'warm'),base);
const passages=Array.from({length:500},(_,i)=>{
 const text=('Allow studio '+i+' to return proofs. ').repeat(52);
 return {id:'p'+i,revision:'v1',startByte:0,endByte:Buffer.byteLength(text),text};
});
measure([{query:'Can studio 42 return proofs?',passages,k:3}],'500 passages');
shutdown();
