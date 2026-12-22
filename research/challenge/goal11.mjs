import {readFileSync} from 'node:fs';
import {challenges,audit} from './audit.mjs';
import {verify,hash,check,inspect,warning,rate} from './check.mjs';
import {dataset} from '../evaluation/dataset.mjs';
import {packet} from '../annotation/schema.mjs';
import {infer,neutral,load} from '../pipeline/local.mjs';
import {searchQuery} from '../reasoning/decision.mjs';

verify(['research/challenge/FREEZE']);
const start=performance.now(),model=await load(),timing={loadMs:performance.now()-start,indexAndQueryMs:[]};
const retrieval=[];
try{
  for(const {id,p} of challenges){
    const input=hash(p);
    check(p,input,[]);
    const t=performance.now();
    const out=await infer(structuredClone(p),model,searchQuery(p));
    timing.indexAndQueryMs.push(performance.now()-t);
    retrieval.push({id,input,ranked:out.rankings.rrf.slice(0,6).map(x=>x.id)});
  }
}finally{await model.release()}
for(const r of retrieval){
  const {ref,p}=challenges.find(x=>x.id===r.id);
  check(p,r.input,ref.citations);
  r.expected=ref.citations.length;
  r.missing=ref.citations.filter(c=>!r.ranked.includes(c.id)).map(c=>c.id);
}
const old=JSON.parse(readFileSync('docs/research-v2/GOAL-10-SIMULATED.json'));
const legacy=dataset('SIMULATED').map(({id,ref})=>{
  const {input,A9,A11}=old.predictions.find(x=>x.id===id);
  check(neutral(packet(id,'B')),input,A11.citations);
  return {id,...inspect(ref.citations,A11.citations,A9.rankings.rrf)};
});
const expected=retrieval.reduce((s,x)=>s+x.expected,0);
const hits=expected-retrieval.reduce((s,x)=>s+x.missing.length,0);
console.error(JSON.stringify(timing));
console.log(JSON.stringify({warning,extraction:await audit(),retrieval,hits,expected,recall:rate(hits,expected),legacy},null,2));
