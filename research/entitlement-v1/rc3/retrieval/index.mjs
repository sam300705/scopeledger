import {check,id,shape} from '../core/intake.mjs';
import vectors from '../../rc2/retrieval/terms.json' with {type:'json'};
const stop=new Set('a an and are as at be by can do does did for from has have how i in is it many may me of on or our per please show that the their there this to under was we what when where which who will with would'.split(' '));
const groups=[
 'allow permit approve authorize permission allowed permitted authorized approval',
 'prohibit prohibit forbid forbidden denied deny ban barred prohibited',
 'amendment amend change addendum revised', 'limit maximum cap ceiling',
 'fee cost price charge billing bill payable payment invoice',
 'cancel terminate termination cancellation', 'deadline due date delivery deliver',
 'notice notify notification','refund reimburse reimbursement','delegate delegation delegated',
 'signature sign signed signer consent', 'revision edit correction rework',
 'include included cover covered allowance entitlement grant quota','extra additional excess overage',
 'expire expiry expiration expires','withdraw revoke revocation revoked','confidential confidentiality privacy',
 'hold reserve reservation earmark','release unlock unreserve','usage consume spend debit',
 'one 1','two 2','three 3','four 4','five 5','six 6','seven 7','eight 8','nine 9','ten 10'
];
const concepts=new Map(groups.flatMap((g,i)=>g.split(' ').map(t=>[t,'#'+i])));
const tokens=s=>(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[])
 .filter(w=>!stop.has(w)).map(w=>w.length>3?w.replace(/ies$/,'y').replace(/(?<!s)s$/,''):w);
function features(words,mode){
 const bag=new Map();
 for(const w of words){
   let key=w;
   if(mode==='fusion')key=concepts.get(w)??w;
   if(mode==='glossary'&&Object.hasOwn(vectors,w)){
     const v=vectors[w];
     key='@'+v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs)));
   }
   bag.set(key,(bag.get(key)??0)+1);
 }
 return bag;
}
export function rank(input,mode){
 check(shape(input,'query passages k'));
 const {query,passages,k}=input;
 check(typeof query==='string'&&query.isWellFormed()&&query.length&&Buffer.byteLength(query)<=512&&
   Number.isInteger(k)&&k>=1&&k<=10&&Array.isArray(passages)&&passages.length<=500);
 let bytes=0;
 const seen=new Set(),rows=[];
 for(const p of passages){
   check(shape(p,'id revision startByte endByte text')&&id(p.id)&&id(p.revision));
   const {text,startByte:a,endByte:b}=p;
   check(typeof text==='string'&&text.isWellFormed()&&text.length&&Number.isSafeInteger(a)&&a>=0&&Number.isSafeInteger(b)&&
     b-a===Buffer.byteLength(text)&&(bytes+=b-a)<=1048576);
   const key=JSON.stringify([p.id,p.revision,a,b]);
   check(!seen.has(key));seen.add(key);
   const words=tokens(text);
   rows.push({key,p,bag:features(words,mode),size:words.length});
 }
 const q=features(tokens(query),mode);
 if(!rows.length||!q.size)return [];
 const avg=rows.reduce((a,r)=>a+r.size,0)/rows.length||1;
 const weights=[...q.keys()].map(w=>[w,Math.log((rows.length+1)/(.5+rows.filter(r=>r.bag.has(w)).length))]);
 for(const r of rows){
   let score=0,hits=0;
   for(const [w,weight] of weights){
     const tf=r.bag.get(w)||0;
     if(tf){hits++;score+=weight*tf*2.2/(tf+1.2*(.25+.75*r.size/avg));}
   }
   const coverage=hits/q.size;
   r.score=coverage>=.34?score*(1+coverage):0;
 }
 return rows.filter(r=>r.score>0).sort((a,b)=>b.score-a.score||(a.key<b.key?-1:1))
   .slice(0,k).map(({p:{id,revision,startByte,endByte}})=>({id,revision,startByte,endByte}));
}
export const retrieve=input=>rank(input,'fusion');
