// Post-measurement diagnostic. No independent validation or decision authority.
import {retrieve as baseline} from '../../rc3/retrieval/index.mjs';
import {retrieve as candidate} from './rank.mjs';
import {norm} from './concepts.mjs';
const key=p=>JSON.stringify([p.id,p.revision,p.startByte,p.endByte]);
const words=s=>norm(s).match(/[\p{L}\p{M}\p{N}_-]+/gu)??[];
const phrase=s=>' '+words(s).join(' ')+' ';
const stop=new Set('a an the of for to by on as in or and from when with which what where who must may can be is at under does how it'.split(' '));
function anchors(query){
 const s=query.normalize('NFKC').trim().replace(/\b(Can|May|Could|Should|Must|Does)\s+(?=\p{Lu})/gu,' ');
 // Multi-token proper names in subject or possessive position.
 const names=[...s.matchAll(/(?:^Can |^May |^Could |\s)(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)+)(?=\s|['’]s\b)/gu)].map(m=>m[1]);
 const object=/(?: for |['’]s )([\p{Ll}-]+ [\p{Ll}-]+)(?: deal)?[?.]?$/u.exec(s)?.[1];
 return [...names,...(object?[object]:[])].map(phrase);
}
export function retrieve(input){
 const initial=candidate(input);
 const {query,passages,k}=input;
 const required=anchors(query);
 const eligible=(required.length?passages.filter(p=>required.every(a=>phrase(p.text).includes(a))):[...passages]).sort((a,b)=>key(a)<key(b)?-1:1);
 if(!eligible.length)return [];
 const valid=new Set(eligible.map(key));
 const results=initial.filter(h=>valid.has(key(h)));
 const q=norm(query);
 const multi=/\b(?:both|all|each|and|together|incompatible|conflicting)\b/.test(q);
 const follow=/\b(?:trace|chain|linked|follow)\b/.test(q);
 if(!multi&&!follow&&results.length)return results;
 if(!multi&&!follow&&/^(?:may|can|could|does|must) /.test(q))return results;
 const prior=baseline({query,k:10,passages:eligible});
 const ranked=new Map();
 for(const [weight,hits] of [[1,prior],[.85,results]])hits.forEach((h,i)=>{
   const x=ranked.get(key(h))??{h,score:0};
   x.score+=weight/(2+i);ranked.set(key(h),x);
 });
 if(follow&&eligible.length<=100){
   // A rare word shared by one source and several related clauses can link evidence.
   const tokens=eligible.map(p=>new Set(words(p.text).filter(t=>t.length>2&&!stop.has(t))));
   const queryWords=new Set(words(query));
   const freq=new Map();
   for(const set of tokens)for(const t of set)freq.set(t,(freq.get(t)??0)+1);
   let best=0,links=[];
   for(const [i,set] of tokens.entries()){
     const direct=[...set].filter(t=>queryWords.has(t)).length;
     if(!direct)continue;
     for(const token of set){
       const n=freq.get(token);
       if(queryWords.has(token)||n<2||n>k)continue;
       const group=tokens.flatMap((s,j)=>s.has(token)?[j]:[]);
       const gain=direct+group.filter(j=>j!==i&&![...tokens[j]].some(t=>queryWords.has(t))).length;
       if(gain>best){best=gain;links=[i,...group.filter(j=>j!==i)];}
     }
   }
   links.forEach((i,j)=>{
     const {id,revision,startByte,endByte}=eligible[i],h={id,revision,startByte,endByte};
     ranked.set(key(h),{h,score:5-j/10});
   });
 }
 return [...ranked.values()].sort((a,b)=>b.score-a.score||(key(a.h)<key(b.h)?-1:1)).slice(0,k).map(r=>r.h);
}
