// Coordinator only. Each family has two visible projections. Signed source indices
// are one-based. Link expectations run from referencing record to its parent.
import {project} from '../benchmark-v2/design.mjs';
import {hash} from '../challenge/check.mjs';
const day=n=>'2026-06-'+String(n).padStart(2,'0')+'T12:00:00.000Z';
const order='Record three new pickups.';
const invoice='Translate two customer invoice pages.';
const pool='Signed studio pool S41 grants 5 pickups. Complete register: H21 hold 2, C92 accepted 1.';
const ban='Signed by Board: V1 excludes invoice pages.';
const change='Signed by Board: V2 replaces V1 in full and includes invoice pages.';
export const groups=[
  ['Marina spots','pickup',order,[
    [1,1,pool],[4,8,'Signed R31 releases 1 from H21.'],[2,2,'Archive shelf H21 is blue.']
  ],[[6,7,2,'+1'],[6,8,3,'+1 +2',[[2,1]]]]],
  ['Harbor training','pickup',order,[
    [1,1,'Signed studio pool S12 grants 4 pickups. Complete register: H88 hold 2, C11 accepted 1.'],
    [3,3,'Signed C22 converts 2 from H88.'],[8,5,'Signed R22 reverses 1 from C22.']
  ],[[7,6,1,'+1 -2',[[2,1]]],[8,6,2,'+1 -2 +3',[[2,1],[3,2]]]]],
  ['Clinic prompts','pickup',order,[
    [1,1,'Signed studio pool S81 grants 4 pickups. Complete register: C17 accepted 2.'],
    [4,4,'Signed A43 adds 1 to S81.'],[6,6,'The delivery envelope is green.']
  ],[[5,5,3,'+1 +2',[[2,1]]],[6,6,3,'+1 +2',[[2,1]]]]],
  ['Copper customs','page',invoice,[[1,1,ban],[5,9,change]],
    [[8,8,0,'+1'],[8,9,2,'-1 +2',[[2,1]]]]],
  ['Velvet harbor','page',invoice,[[1,1,'Signed by Guild: V4 excludes invoice pages.'],
    [9,7,'Signed by Guild: V5 replaces V4 in full and includes invoice pages.']],
    [[8,8,0,'+1'],[9,8,2,'-1 +2',[[2,1]]]]],
  ['Orchid billing','page',invoice,[[1,1,'Signed schedule Opera. Translation of customer invoices is excluded.']],
    [[7,7,0,'+1',[],'Cancel the catalog request. '],[7,7,'REFUSE','',[],'Do not ']]],
  ['Delta exports','page',invoice,[[1,1,'Signed by Desk: V6 includes invoice pages.'],
    [2,2,'Unsigned note: exclusions may follow.'],[7,7,'Signed by Desk: V7 excludes invoice pages.']],
    [[6,6,2,'+1'],[7,7,'AMBIGUOUS','+1 -3']]],
  ['Depot access','page',invoice,[[1,1,'Signed schedule Gold. Translation of customer invoices is excluded.']],
    [[7,7,0,'+1'],[7,7,'REFUSE','',[],'Since yesterday, ']]]
];
export function build([contract,unit,action,events,views],index){
  return views.map(([t,k,out,signed,edges=[],prefix=''],v)=>{
    const request=prefix+action,T=day(t),K=day(k);
    const {evidence}=project({events:events.map(([a,b,text],i)=>({text,id:'r'+(i+1),effective:day(a),recorded:day(b)}))},{request,T,K});
    const demand=unit==='pickup'?3:2;
    const p={schema:'annotation-v1',language:'en',request,action,start:[...prefix].length,end:[...request].length,
      T,K,contract,obligation:unit==='pickup'?'Studio takes':'Invoice translation',unit,period:'2026-06 UTC',demand,
      rule:unit==='pickup'?'Signed studio pickups use accepted takes and current holds.':'Apply the governing signed translation schedule.',evidence};
    const ids={};
    const scope=hash(p);
    for(const e of evidence)e.id=ids[e.id.slice(1)]=hash([scope,e.id]).slice(0,24);
    const citations=signed?signed.split(' ').map(token=>{
      const e=evidence.find(e=>e.id===ids[token.slice(1)]);
      return {id:e.id,side:token[0]==='+'?'support':'oppose',quote:e.text,start:0,end:[...e.text].length};
    }):[];
    const numeric=typeof out==='number';
    const label=numeric?(out===0?'OUT_OF_SCOPE':out===demand?'IN_SCOPE':'PARTIALLY_IN_SCOPE'):out;
    return {id:'n'+index+v,family:contract,lineage:hash(groups[index]),partition:'exposed',p,
      input:hash(p),edges:edges.map(edge=>edge.map(n=>ids[n])),ref:{label,covered:numeric?out:null,excess:numeric?demand-out:null,citations}};
  });
}
export const fresh=groups.flatMap(build);
