import {retrieve as lexical} from '../../rc3/retrieval/index.mjs';
import {concepts,applies} from '../../rc4/captain/concepts.mjs';
import {encoder,cosine} from './embeddings.mjs';
import {intent,scoped,tokens,normalize} from './identity.mjs';
const key=p=>JSON.stringify([p.id,p.revision,p.startByte,p.endByte]);
const hit=({id,revision,startByte,endByte})=>({id,revision,startByte,endByte});
function signals(q,p){
 const c=concepts(p.text),a=q.concept,notes=[];
 let bias=0;
 function mark(label,ok,weight){
   bias+=ok?weight:-weight;
   notes.push(label+(ok?' matches':' differs'));
 }
 if(a.recipient&&c.recipient)mark('recipient',a.recipient===c.recipient,.14);
 if(a.actor&&c.actor&&a.actor!=='who')mark('actor',a.actor===c.actor,.11);
 if(a.quantity&&c.quantity&&a.quantity.op==='exactly')mark('threshold',applies(a.quantity,c.quantity),.13);
 if(q.type==='precedence'&&c.parent&&c.parent!==c.revision)mark('replacement',true,.1);
 if(a.dates.start&&c.dates.start&&c.dates.end){
   mark('interval',c.dates.start<=a.dates.start&&a.dates.start<=c.dates.end,.18);
   if(a.dates.seen&&c.dates.seen)mark('knowledge',c.dates.seen<=a.dates.seen,.2);
 }
 if(c.negative)notes.push('negative language');
 return {notes,bias,negative:c.negative,actions:c.actions};
}
export function engine(scope){
 const model=encoder(scope);
 function search(request){
   lexical(request); // enforce the shared protocol on the entire preauthorized pool
   const {query,passages,k}=request,q=intent(query);
   const {issues,allowed}=scoped(q,passages);
   if(!allowed.size||!q.tokens.size)return {type:q.type,issues,rows:[]};
   const pool=[...allowed];
   const prior=lexical({query,passages:pool,k:10});
   const position=new Map(prior.map((p,i)=>[key(p),1/(i+1)]));
   const matrix=model.encode([q.text,...q.parts,...pool.map(p=>normalize(p.text))]);
   const facets=matrix.slice(1,1+q.parts.length);
   const index=pool.map((p,i)=>({p,key:key(p),features:tokens(p.text),embedding:matrix[i+1+facets.length]}));
   const weights=[...q.tokens].map(t=>[t,1+Math.log((1+pool.length)/(1+index.filter(r=>r.features.has(t)).length))]);
   const total=weights.reduce((s,[,w])=>s+w,0);
   for(const r of index){
     const s=signals(q,r.p);
     const overlap=weights.reduce((n,[t,w])=>n+(r.features.has(t)?w:0),0)/total;
     const semantic=cosine(matrix[0],r.embedding);
     const parts=facets.map(f=>cosine(f,r.embedding));
     const affinity=Math.max(semantic,...parts);
     Object.assign(r,s,{overlap,semantic,parts,affinity,score:.59*semantic+.23*overlap+
       .09*(position.get(r.key)??0)+.09*affinity+s.bias});
   }
   // A distinguishing term shared with a primary match can bridge separate clauses.
   if(/\b(trace|chain|linked|follow)\b/.test(q.text)&&index.length<=100){
     const primary=index.slice().sort((a,b)=>b.score-a.score||(a.key<b.key?-1:1))[0];
     const anchors=[...primary.features].filter(t=>t.length>=4&&!q.tokens.has(t));
     for(const t of anchors){
       const linked=index.filter(r=>r.features.has(t));
       if(linked.length<2||linked.length>3)continue;
       for(const r of linked)if(r!==primary){
         r.bridge=true;r.notes.push('shared term: '+t);
         r.score=Math.min(primary.score-.02,r.score+.24);
       }
     }
   }
   const candidates=index.filter(r=>r.bridge||r.affinity>=.32||r.overlap>=.5);
   const rows=[],picked=[],coverage=facets.map(()=>0);
   while(candidates.length&&rows.length<k){
     let best,top=-Infinity;
     for(const r of candidates){
       const gain=r.parts.reduce((sum,v,i)=>sum+Math.max(0,v-coverage[i]),0);
       const redundancy=Math.max(0,...picked.map(x=>cosine(r.embedding,x.embedding)));
       const score=r.score+(q.multi ? .15*gain-.18*redundancy : 0);
       if(score>top||score===top&&r.key<best.key){top=score;best=r;}
     }
     if(!rows.length&&top<.29)break;
     if(!q.multi&&rows.length&&top<rows[0].score-.31)break;
     rows.push({hit:hit(best.p),score:top,semantic:best.semantic,overlap:best.overlap,reasons:best.notes});
     best.parts.forEach((v,i)=>coverage[i]=Math.max(v,coverage[i]));
     candidates.splice(candidates.indexOf(best),1);picked.push(best);
   }
   return {type:q.type,issues:rows.length?issues:[...issues,'insufficient match'],rows};
 }
 return {search,retrieve:x=>search(x).rows.map(r=>r.hit),clear:model.clear,count:model.count};
}
const evaluation=engine('public-evaluation-v1');
export const retrieve=evaluation.retrieve;
