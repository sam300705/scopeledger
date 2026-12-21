import {fixture,reviewedHistory} from '../../tests/fixtures/trusted-history';
import {calculate,attest,visible,type Book,type Fact,type Scope} from './ledger';
import {pathToFileURL} from 'node:url';
export const march=(n:number)=>new Date(Date.UTC(2026,2,n)).toISOString();
export function regression(day:number,known:number){
  const q={effective:march(day),known:march(known),demand:4};
  const data=fixture(q);
  if(!reviewedHistory(q,data))throw Error('Unreviewed fixture');
  const {workspace,project,baseline,obligation,unit,period,start,end,rule}=data.term;
  if(unit!=='revision-round')throw Error('Unexpected unit');
  const scope:Scope={workspace,project,baseline,obligation,unit,period,revision:'1',language:'en',service:'brochure'};
  const sources=data.rows.map(({event:e})=>({scope,id:e.id,text:e.evidence.text,version:1,effective:e.effective,recorded:e.recorded}));
  const facts:Fact[]=data.rows.map(({event:e,provenance})=>({
    id:e.id,source:e.id,version:1,n:e.units,kind:e.kind==='consume'?'accept':e.kind==='reserve'?'hold':e.kind,
    start:0,end:[...e.evidence.text].length,quote:e.evidence.text,target:e.target,signed:true,
    identities:e.kind==='consume'?provenance.batches:e.kind==='reserve'?['booking-5']:undefined
  }));
  return {term:{scope,start,end,rule,grant:'Agreement §4',reductions:false},query:{action:'Add four revision rounds',demand:4,T:q.effective,K:q.known},sources,facts} satisfies Book;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(JSON.stringify({mode:'SIMULATED assisted diagnostic • retrospective March 12 review',runs:[[5,5],[5,10],[5,11],[11,11]].map(([t,k])=>{
    const b=regression(t,k),review=attest(b,'Fictional March review');
    return {input:visible(b),review,result:calculate(b,review)};
  })},null,2));
}
