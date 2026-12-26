import {retrieve as frozen} from '../retrieve.mjs';
import {norm,paraphrase,concepts,applies} from './concepts.mjs';
const key=h=>JSON.stringify([h.id,h.revision,h.startByte,h.endByte]);
export function explain(input){
 const original=frozen(input);
 const {query,passages,k}=input;
 const text=norm(query),q=concepts(query);
 const rewrite=paraphrase(query);
 let pool=k===10?original:frozen({query,passages,k:10});
 if(!pool.length&&rewrite!==text&&Buffer.byteLength(rewrite)<=512){
   pool=frozen({query:rewrite,passages,k:10});
 }
 const lookup=new Map(passages.map(p=>[key(p),p]));
 const ranked=pool.map((hit,index)=>{
   const p=concepts(lookup.get(key(hit)).text);
   const reasons=[];
   let score=0;
   function add(n,label){score+=n;reasons.push(label);}
   if(q.recipient&&p.recipient)add(q.recipient===p.recipient?8:-8,q.recipient===p.recipient?'recipient matches':'different recipient');
   if(q.actor&&p.actor&&q.actor!=='who')add(q.actor===p.actor?5:-5,q.actor===p.actor?'actor matches':'different actor');
   if(/\b(latest|current|amended|superseding)\b/.test(text)&&p.parent&&p.parent!==p.revision)
     add(4,'explicit replacement');
   const {start,end,seen}=p.dates;
   if(q.dates.start&&start&&end){
     const effective=start<=q.dates.start&&q.dates.start<=end;
     add(effective?6:-6,effective?'inside effective interval':'outside effective interval');
     if(q.dates.seen&&seen)add(seen<=q.dates.seen?6:-10,seen<=q.dates.seen?'known by cutoff':'recorded later');
   }
   if(q.quantity&&p.quantity&&q.quantity.op==='exactly'){
     const match=applies(q.quantity,p.quantity);
     add(match?6:-6,match?'unit and threshold match':'unit or threshold mismatch');
   }
   if(p.negative)reasons.push('negative language');
   return {hit,index,score,reasons,actions:p.actions};
 });
 ranked.sort((a,b)=>b.score-a.score||a.index-b.index);
 // Preserve coverage on multi-action requests before filling duplicate slots.
 const result=[],covered=new Set();
 while(ranked.length&&result.length<k){
   const next=ranked.findIndex(r=>r.actions.some(a=>q.actions.includes(a)&&!covered.has(a)));
   const [row]=ranked.splice(next<0?0:next,1);
   row.actions.forEach(a=>covered.add(a));
   result.push(row);
 }
 return result;
}
export const retrieve=input=>explain(input).map(r=>r.hit);
