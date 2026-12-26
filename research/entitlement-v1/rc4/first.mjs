import {retrieve as previous} from '../rc3/retrieval/index.mjs';

// Explicit English research vocabulary. Preserve the distinction between returning
// an item and getting a refund. Polarity is evidence, never a ranking permission.
const lexicon=[
 'return returns returned returning','refund refunds refunded reimbursement reimburse',
 'inspect inspection inspections inspectable inspected','export exports exporting exported',
 'warranty warranties guarantee','cancel cancels cancellation cancelled',
 'repair repairs fix fixes','deliver delivers delivery delivered','renew renewal extend extension',
 'reserve reservation reserves reserved','transfer transfers transferred',
 'release releases unlock','consume consumption consumed','grant grants granted',
 'reverse reversal','retain retention','approve approval','revoke revocation',
 'delegate delegation','pay payment','convert conversion','replace replacement replaces'
];
const aliases=new Map(lexicon.flatMap(g=>g.split(' ').map(w=>[w,g.split(' ')[0]])));
const ignore=new Set(('a an and as at are be by can could do does did for from have has hold how i in is it may me must of on or our please rights right shall show that the their there this to under was we what when where which who will with would '+
 'not no never permitted allowed prohibited forbidden allow deny despite except general policy terms must under any about if without also').split(' '));
function parse(text){
 const normalized=text.normalize('NFKC').toLowerCase()
  .replace(/\b(?:send|give|ship) back\b/g,'return')
  .replace(/\b(?:recover the purchase price|get (?:my |the )?money back)\b/g,'refund')
  .replace(/\bcall off\b/g,'cancel').replace(/\blook over\b/g,'inspect')
  .replace(/\bdrop off\b/g,'deliver').replace(/\bset aside\b/g,'reserve')
  .replace(/\bhand over\b/g,'transfer');
 const actions=new Set(),context=new Set();
 for(const word of normalized.match(/[\p{L}\p{M}\p{N}]+/gu)??[]){
  if(aliases.has(word))actions.add(aliases.get(word));
  else if(!ignore.has(word))context.add(word);
 }
 return {actions,context};
}
const key=p=>JSON.stringify([p.id,p.revision,p.startByte,p.endByte]);
export function retrieve(input){
 const prior=previous(input); // Inherit validation and fallback for unrecognized predicates.
 const q=parse(input.query);
 if(!q.actions.size)return prior;
 const rows=input.passages.map(p=>({p,key:key(p),...parse(p.text)}));
 const ranks=new Map(prior.map((h,i)=>[key(h),1/(i+1)]));
 const anchors=[...q.context].filter(w=>rows.some(r=>r.context.has(w)));
 // Disallow joining a subject from one passage with a predicate from another.
 // A missing context term across the entire pool cannot anchor a match.
 const pool=[];
 for(const r of rows){
   r.matches=[...q.actions].filter(a=>r.actions.has(a));
   if(!r.matches.length||!anchors.every(w=>r.context.has(w)))continue;
   if(q.context.size&&!anchors.length)continue;
   pool.push(r);
 }
 const hits=[],covered=new Set();
 while(pool.length&&hits.length<input.k){
   let best,score=-1;
   for(const r of pool){
     const fresh=r.matches.filter(a=>!covered.has(a)).length;
     const value=4*fresh+2*r.matches.length+(ranks.get(r.key)??0);
     if(value>score||(value===score&&r.key<best.key)){best=r;score=value;}
   }
   for(const a of best.matches)covered.add(a);
   const {id,revision,startByte,endByte}=best.p;
   hits.push({id,revision,startByte,endByte});
   pool.splice(pool.indexOf(best),1);
 }
 return hits;
}
