import {performance} from 'node:perf_hooks';
import {corpus} from '../../assurance/audit.mjs';
import {retrieve as previous} from '../../../rc3/retrieval/index.mjs';
import {retrieve as original} from '../../retrieve.mjs';
import {retrieve as successor} from '../rank.mjs';
import {retrieve as diagnostic} from '../explore.mjs';
const queries=corpus().map(({query,passages})=>({query,passages,k:3}));
const passage='Ana may inspect prints. '.repeat(80);
const large={query:'May Ana inspect prints?',k:3,passages:Array.from({length:500},(_,i)=>({id:'a'+i,revision:'v1',
 text:passage,startByte:0,endByte:Buffer.byteLength(passage)}))};
for(const [name,run] of Object.entries({previous,original,successor,diagnostic})){
 for(const [size,rows] of [['716 queries',queries],['960000 bytes',[large]]]){
   const pass=()=>{const start=performance.now();for(const q of rows)run(q);return performance.now()-start;};
   pass();
   const ms=Array.from({length:5},pass).sort((a,b)=>a-b);
   console.log(JSON.stringify({name,size,medianMs:+ms[2].toFixed(2),maxMs:+ms[4].toFixed(2),nodePeakKiB:process.resourceUsage().maxRSS}));
 }
}
