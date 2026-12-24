import {performance} from 'node:perf_hooks';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';
import {act,day,scope} from './fixtures.mjs';
import {project} from './index.mjs';
import {admit} from './admission.mjs';
import {reconstruct} from './history.mjs';

assert.ok(global.gc,'Run with node --expose-gc benchmark.mjs');
console.log(process.version, process.platform, process.arch, cpus()[0].model);
console.log('events operation median_ms min_ms max_ms median_heap_delta_MiB');
const query={scope,T:day(5),K:day(5),demand:6,
  review:{scope,T:day(5),K:day(5),complete:true,permitted:true,recordedAt:day(1)}};
function bench(n,name,run) {
  for(let i=0;i<2;i++) assert.equal(run(),n);
  const times=[],heap=[];
  for(let i=0;i<5;i++){
    global.gc();
    const start=process.memoryUsage().heapUsed;
    const t=performance.now();
    const count=run();
    times.push(performance.now()-t);
    heap.push((process.memoryUsage().heapUsed-start)/2**20);
    assert.equal(count,n);
  }
  for(const xs of [times,heap]) xs.sort((a,b)=>a-b);
  console.log(n,name,...[times[2],times[0],times[4],heap[2]].map(x=>x.toFixed(2)));
}
for(const n of [100,1000,10000,100000]){
  const grants=Array.from({length:n},(_,i)=>act(i,'grant',1));
  const rows=grants.slice();
  for(let i=1;i<n;i+=2) rows[i]=act(i,'reserve',1);
  for(let i=2;i<n;i+=2) rows[i]=act(i,'convert',1,i-1);
  rows[0]=act(0,'grant',n);
  const retries=rows.concat(rows.filter((_,i)=>i%10===0));
  const hidden=rows.concat(rows.filter((_,i)=>i%10===0).map(e=>({...e,recordedAt:day(6)})));
  bench(n,'grants',()=>project(grants).steps.length);
  bench(n,'targets',()=>project(rows).steps.length);
  bench(n,'admit',()=>admit(scope,rows).events.length);
  bench(n,'retries+10%',()=>admit(scope,retries).events.length);
  bench(n,'history',()=>reconstruct(rows,query).steps.length);
  bench(n,'future+10%',()=>reconstruct(hidden,query).steps.length);
}
