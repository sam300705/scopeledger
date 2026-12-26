import {isDeepStrictEqual as equal} from 'node:util';
import {canonical} from '../../integration/intake.mjs';
import {resolveV2} from '../../rc2/authority/v2.mjs';
import {allocate,checkpoint,resume,incremental} from '../../rc2/accounting/index.mjs';
import {passages,check,sha} from './intake.mjs';
export const binding=config=>sha(canonical(config));
const markers=new Map([['One unit equals one round.','rule'],['All listed terms apply.','precedence'],['Inventory complete.','inventory']]);
export function propose(docs){
 check(docs.length<=64&&docs.reduce((n,d)=>n+d.blocks.length,0)<=500,'REVIEW_LIMIT');
 const proposals=[],edges=[],conflicts=[];
 for(const d of docs)for(const p of passages(d)){
   const text=p.text.trim();
   const ref={sourceId:d.id,revision:d.revision,startByte:p.startByte,endByte:p.endByte,quote:p.text};
   const m=/^(Allow|Deny|Record) (\w+) (grant|consume|reserve|convert|release|reverse) ([1-9]\d*) rounds?(?: as (\w+) on (\d{4}-\d\d-\d\d)(?: against (\w+))?)?\.$/.exec(text);
   const parent=/^Supplements ([\w-]+)\.$/.exec(text);
   if(parent){edges.push({from:d.id,to:parent[1],ref});continue;}
   if(markers.has(text)){proposals.push({kind:markers.get(text),ref});continue;}
   if(!m||(m[1]==='Record')!==!!m[5]){proposals.push({kind:'unknown',ref});continue;}
   const [,kind,actor,action,n,key,date,target]=m;
   const term={kind,actor,action,n:Number(n),key,date,target:target??null,ref};
   if(kind!=='Record')for(const t of proposals){
     if(['Allow','Deny'].includes(t.kind)&&t.kind!==kind&&actor===t.actor&&action===t.action){check(conflicts.length<1000,'REVIEW_LIMIT');conflicts.push([t.ref,ref]);}
   }
   proposals.push(term);
 }
 return {proposals,edges,conflicts};
}
function graph(records,edges){
 const byId=new Map(records.map(x=>[x.d.id,x]));
 check(byId.size===records.length,'AMBIGUOUS_REVISION');
 const links=new Map();
 for(const {from,to} of edges){
   check(byId.has(to)&&!links.has(from),'PREDECESSOR');
   check(byId.get(from).e>=byId.get(to).e,'BACKDATED');
   links.set(from,to);
 }
 for(const id of byId.keys()){
   const seen=new Set();
   for(let k=id;k;k=links.get(k)){check(!seen.has(k),'CYCLE');seen.add(k);}
 }
 check(links.size===records.length-1,'DISCONNECTED');
}
function reconcile(policy,p,d){
 check(policy.ledger===p.scope.contract&&policy.revision===p.scope.revision&&policy.unit==='round'&&
  p.scope.unit==='revision-round'&&policy.currency===null&&p.scope.currency===null,'DIMENSION');
 const acts=d.steps.map(({event})=>{
   const a=p.events.find(x=>x.id===event);
   return {id:event,key:a.key,ledger:policy.ledger,unit:policy.unit,currency:null,seq:a.sequence,
     kind:a.action,n:a.units,at:a.effectiveAt,known:a.recordedAt,source:a.evidence[0].sourceId,revision:a.evidence[0].revision,
     ...(a.action==='grant'?{end:p.scope.endExclusive,carry:null}:
       {owner:a.actor,...(a.target?{target:a.target}:{grants:null})})};
 });
 const replay=allocate(policy,acts,p.T);
 check(replay.ok,'ACCOUNTING');
 check(equal(d.steps,replay.steps.map(({id,G,H,C,A})=>({event:id,granted:G,held:H,consumed:C,available:A}))),'DIVERGENCE');
 const split=acts.findIndex(a=>a.at>acts[0].at);
 if(split>0){
   const snap=checkpoint(policy,acts.slice(0,split),acts[0].at);
   check(snap.ok&&equal(replay,resume(policy,snap.token,acts,p.T))&&
     equal(replay,incremental(policy,snap.token,acts.slice(split),p.T)),'SNAPSHOT');
 }
 return replay;
}
export function decide(db,config,token,demand){
 try{
   const {scope,T,K,policy}=config;
   return db.view(T,K,binding(config),token,(docs,records,identity)=>{
     check(equal(identity,[scope.tenant,scope.project,scope.contract]),'SCOPE');
     const plan=propose(docs);
     graph(records,plan.edges);
     const review={complete:true,T,K,recordedAt:K};
     const sources=records.map(({d,e,r})=>({id:d.id,scope,effectiveAt:e,recordedAt:r,revision:d.revision,text:d.text,sha256:d.textSha256}));
     const events=[],mandates=[];
     for(const t of plan.proposals){
       check(t.kind!=='unknown','UNRECOGNIZED');
       if(!t.action){check(!review[t.kind],'DUPLICATE');review[t.kind]=t.ref;continue;}
       const source=sources.find(s=>s.id===t.ref.sourceId);
       const base={scope,actor:t.actor,action:t.action,verified:true,target:t.target,coSigners:[],recordedAt:source.recordedAt};
       if(t.kind==='Record'){
         const at=t.date+'T12:00:00.000Z';
         check(at>=source.effectiveAt&&at<=T,'ACT_DATE');
         events.push({...base,id:t.key,key:t.key,effectiveAt:at,units:t.n,sequence:events.length,evidence:[t.ref]});
       }else mandates.push({...base,id:'m'+mandates.length,effectiveAt:source.effectiveAt,effect:t.kind.toLowerCase(),
         controlling:false,issuer:'ROOT',parent:null,mayDelegate:false,untilExclusive:scope.endExclusive,maxPerAct:t.n,proof:[t.ref]});
     }
     check(new Set(events.map(e=>e.effectiveAt)).size===events.length,'AMBIGUOUS_ORDER');
     const packet={version:1,policy:'synthetic-v1',scope,T,K,demand,events,mandates,sources,withdrawals:[],review};
     const decision=resolveV2({allowed:true,scope},()=>({version:2,packet,clauses:[]}));
     if(decision.outcome!=='review')return {decision,plan};
     return {decision,plan,ledger:reconcile(policy,packet,decision)};
   });
 }catch{return {decision:{outcome:'blocked'}};}
}
