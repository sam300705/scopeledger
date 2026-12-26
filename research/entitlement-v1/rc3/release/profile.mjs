import {retrieve} from '../retrieval/index.mjs';
import {sample} from '../lab/examples.mjs';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
function measure(name,count,run){
 run();
 const ms=[];
 for(let i=0;i<count;i++){
   const t=performance.now();run();ms.push(performance.now()-t);
 }
 ms.sort((a,b)=>a-b);
 console.log(JSON.stringify({name,count,medianMs:+ms[Math.floor(count/2)].toFixed(2),maxMs:+ms.at(-1).toFixed(2),
  nodeHighWaterKiB:process.resourceUsage().maxRSS}));
}
const passages=Array.from({length:500},(_,i)=>{
 const text='Reserve two rounds for editing. '.repeat(60);
 return {id:'d'+i,revision:'r1',startByte:0,endByte:Buffer.byteLength(text),text};
});
measure('500 passages, 960000 bytes',11,()=>assert.equal(retrieve({query:'reserve edits',k:3,passages}).length,3));
for(const fmt of ['txt','pdf','docx'])measure(fmt+' generation through balance',5,()=>assert.equal(sample(undefined,[],fmt).ledger.totals.A,3));
