import {rank} from '../retrieval/index.mjs';
import {inspect} from '../evidence/index.mjs';
import {build} from './public.mjs';
const {spans}=inspect(build('conflict').packet.sources);
const probes=[
 ['grant 8','g'],['hold 5','h'],['consume 3','d'],['reverse 1 d','r'],
 ['release 2 h','a'],['convert 2 h','x'],['prohibit R release','ban'],['one batch','q'],
 ['allowance 8','g'],['earmark 5','h'],['debit 3','d'],['refund 1 d','r'],
 ['unlock 2 h','a'],['transfer 2 h','x'],['ban release','ban'],['revision','q']
];
for(const mode of ['lexical','semantic','hybrid']){
  const ranks=probes.map(([q,key])=>1+rank(spans,q,mode).findIndex(d=>d.ref.sourceId===key));
  console.log(JSON.stringify({mode,n:ranks.length,top1:ranks.filter(r=>r===1).length,
    top3:ranks.filter(r=>r>0&&r<=3).length,mrr:ranks.reduce((s,r)=>s+(r?1/r:0),0)/ranks.length}));
}
