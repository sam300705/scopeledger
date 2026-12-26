import {check,id,shape,locate,passages,sha} from '../../rc3/core/intake.mjs';
import {concepts} from './concepts.mjs';
const identity=d=>d.id+'@'+d.revision;
export function instant(s){
 check(typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s,'TIME');
 return s;
}
export function verifyDoc(d){
 check(shape(d,"v ok id revision text textSha256 rawSha256 blocks")&&d.ok===true&&d.v===1&&id(d.id)&&id(d.revision)&&typeof d.text==='string'&&d.text.isWellFormed()&&
 Buffer.byteLength(d.text)<=1048576&&d.textSha256===sha(d.text)&&/^[a-f0-9]{64}$/.test(d.rawSha256)&&
 Array.isArray(d.blocks)&&d.blocks.length&&d.blocks.length<=10000,'SOURCE');
 let offset=0;
 for(const [i,b] of d.blocks.entries()){
   check(shape(b,'index page startByte endByte text')&&b.index===i&&b.startByte===offset&&typeof b.text==='string'&&b.text.length&&b.text.isWellFormed()&&
      (b.page===null||(Number.isInteger(b.page)&&b.page>=1&&b.page<=200)),'BLOCK');
   offset+=Buffer.byteLength(b.text);
   check(b.endByte===offset++,'OFFSET');
 }
 check(d.blocks.map(b=>b.text).join('\n')===d.text,'JOIN');
}
export function review(records,T,K){
 instant(T);instant(K);
 const docs=new Map(),terms=[],links=[],issues=[],conflicts=[];
 check(Array.isArray(records)&&records.length<=64);
 for(const {document:d,effective,recorded} of records){
   if(instant(recorded)>K||instant(effective)>T)continue;
   verifyDoc(d);
   const key=identity(d);
   check(!docs.has(key),'DUPLICATE');
   docs.set(key,{d,effective,recorded});
 }
 for(const [key,{d}] of docs){
   for(const p of passages(d)){
     check(terms.length+links.length<500,'REVIEW_LIMIT');
     const ref=locate(d,p),text=p.text.trim();
     const link=/^(Replaces|References|Supplements) ([\w-]+@[\w-]+)\.$/.exec(text);
     if(link){
       links.push({kind:link[1],from:key,to:link[2],ref});
       continue;
     }
     const m=/^([\w-]+) (may not|may|must not|must) ([\w-]+) ([\w-]+)(?: if ([\w-]+))?\.$/.exec(text);
     const features=concepts(text);
     if(!m){issues.push({kind:'unresolved text',key,ref});}
     const clause=m?{actor:m[1],effect:m[2],action:m[3],item:m[4],condition:m[5]??null}:null;
     terms.push({key,ref,clause,features});
   }
 }
 const parent=new Map(),superseded=new Set();
 for(const edge of links){
   const {kind,from,to,ref}=edge;
   if(!docs.has(to)){issues.push({kind:'missing source',key:from,ref});continue;}
   if(kind!=='Replaces')continue;
   if(parent.has(from)||superseded.has(to))issues.push({kind:'ambiguous replacement',key:from,ref});
   if(docs.get(from).effective<docs.get(to).effective)issues.push({kind:'backdated replacement',key:from,ref});
   parent.set(from,to);superseded.add(to);
 }
 for(const key of parent.keys()){
   const path=new Set();
   for(let k=key;k;k=parent.get(k)){
     if(path.has(k)){issues.push({kind:'cycle',key});break;}
     path.add(k);
   }
 }
 for(const [i,a] of terms.entries()){
   const c=a.clause;
   if(!c)continue;
   if(c.condition)issues.push({kind:'condition requires evidence',key:a.key,ref:a.ref});
   for(const b of terms.slice(0,i)){
     const other=b.clause;
     if(!other||other.actor!==c.actor||other.action!==c.action||other.item!==c.item)continue;
     if(c.effect.endsWith('not')===other.effect.endsWith('not'))continue;
     check(conflicts.length<1000,'CONFLICT_LIMIT');
     conflicts.push({refs:[b.ref,a.ref],replacementClaim:superseded.has(a.key)||superseded.has(b.key)});
   }
 }
 // A replacement claim alone never erases opposing evidence.
 return {authority:false,status:!docs.size||issues.length||conflicts.length?'clarify':'review only',
   terms,links,issues,conflicts};
}
