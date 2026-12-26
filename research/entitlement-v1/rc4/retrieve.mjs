import {retrieve as first} from './first.mjs';

// Tighten explicit single-party questions. Keep the original ranker for
// open-ended evidence lookup where dates or modifiers can be implicit.
const direct=/^(?:may|can|could|must|does)\s+([\p{L}\p{M}\p{N}_-]+)\s+(.+)$/iu;
const words=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}_-]+/gu)??[];
const norm=s=>s.normalize('NFKC').trim().toLowerCase().replace(/[?!.]+$/,'');
const join=/^(.+?)\s+([\p{L}\p{M}\p{N}_-]+)\s+and\s+(?:the\s+)?([\p{L}\p{M}\p{N}_-]+)$/u;
function explicit(input,query){
 const fields=direct.exec(query);
 if(!fields)return first(input);
 const [,actor,tail]=fields;
 const recipient=/\bto\s+([\p{L}\p{M}\p{N}_-]+)$/u.exec(tail)?.[1];
 const pool=input.passages.filter(p=>{
   const sequence=words(p.text);
   if(!sequence.includes(actor))return false;
   if(!recipient)return true;
   const to=sequence.findIndex((t,i)=>t==='to'&&sequence[i+1]===recipient);
   return to>=0&&sequence.indexOf(actor)<to;
 });
 // An explicitly named item cannot disappear simply because no passage mentions it.
 const object=/^(?:[\p{L}]+|send back|give back|ship back|call off|look over|drop off|set aside|hand over)\s+(?:the\s+)?([\p{L}\p{M}\p{N}_-]+)(?:\s+to\s+[\p{L}\p{M}\p{N}_-]+)?$/u.exec(tail)?.[1];
 const passages=object?pool.filter(p=>words(p.text).includes(object)):pool;
 return first({...input,query,passages});
}
export function retrieve(input){
 const initial=first(input); // validates the complete original request before filtering
 const query=norm(input.query);
 const subject=direct.exec(query)?.[1];
 if(!subject||['i','we','you','they','the','a','an'].includes(subject)||Buffer.byteLength(query)>512)return initial;
 const split=join.exec(query);
 if(!split)return explicit(input,query);
 const lists=split.slice(2).map(noun=>explicit(input,split[1]+' '+noun));
 const result=[],seen=new Set();
 for(let i=0;i<input.k;i++)for(const list of lists){
   const hit=list[i],key=JSON.stringify(hit);
   if(!hit||seen.has(key))continue;
   seen.add(key);result.push(hit);
   if(result.length===input.k)return result;
 }
 return result;
}
