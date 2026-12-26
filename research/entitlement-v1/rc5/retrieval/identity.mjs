import {concepts,paraphrase} from '../../rc4/captain/concepts.mjs';
const stop=new Set('a an and for of in does on at to can may with must or after when what who whose which how much shall should do is if from the has his its it where about are did any before by as under all both that was were have be this will me give show find explain please'.split(' '));
export const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[’']s\b/gu,'').replace(/[\p{Pd}]/gu,'-').replace(/\s+/g,' ').trim();
export const words=s=>normalize(s).match(/[\p{L}\p{M}\p{N}_-]+/gu)??[];
const phrase=s=>' '+words(s).join(' ')+' ';
const namePattern=/[\p{Lu}][\p{L}\p{N}_-]*(?: [\p{Lu}][\p{L}\p{N}_-]*){0,5}/gu;
export function aliases(passages){
 const map=new Map();
 for(const p of passages){
  for(const m of p.text.matchAll(/([\p{Lu}][\p{L}\p{N}-]*(?: [\p{Lu}][\p{L}\p{N}-]*){0,4}) (?:also known as|trading as|aka) ([\p{Lu}][\p{L}\p{N}-]*(?: [\p{Lu}][\p{L}\p{N}-]*){0,4})/gu)){
   const name=normalize(m[1]),key=normalize(m[2]);
   const item=map.get(key)??{names:new Set(),sources:[]};
   item.names.add(name);item.sources.push(p.id);map.set(key,item);
  }
 }
 return map;
}
export function intent(s){
 const text=normalize(s);
 const multi=/\b(both|all|every|chain|and|trace|together|incompatible|conflict|steps)\b/.test(text);
 const parts=multi?text.split(/\s+(?:and|plus|as well as)\s+/).filter(Boolean).slice(0,3):[];
 const names=[...s.normalize('NFKC').replace(/(?:^|[.?!] +)(?:\p{Lu}\p{Ll}+)\s+(?=\p{Lu})/gu,'').matchAll(namePattern)]
  .map(m=>normalize(m[0])).filter(n=>!stop.has(n));
 const anchors=names.filter(n=>n.includes(' '));
 const role=/^(?:can|may|must|does|could) ([\p{Lu}][\p{L}-]*(?: [\p{Lu}][\p{L}-]*)*) /u.exec(s.normalize('NFKC').replace(/^\w+/,w=>w.toLowerCase()));
 if(role&&role[1]!=='I')anchors.push(normalize(role[1]));
 const literal=/^(?:may|can|must|could) [\p{L}-]+ (?:return|deliver|inspect|repair|reserve|release|transfer) (?:the )?([\p{L}-]+)(?: to [\p{L}-]+)?[?.]?$/u.exec(text);
 if(literal)anchors.push(literal[1]);
 const object=/(?: for |[’']s )([\p{Ll}-]+ [\p{Ll}-]+)(?: deal)?[?.]?$/u.exec(s)?.[1];
 if(object)anchors.push(object);
 return {text,multi,parts,anchors,concept:concepts(s),tokens:tokens(s),
   type:/\b(who|whom|recipient)\b/.test(text)?'role':/\b(current|amendment|latest|replaces)\b/.test(text)?'precedence':
     /\b(how much|quantity|exactly|amount)\b/.test(text)?'quantity':multi?'compound':'lookup'};
}
export function tokens(s){
 return new Set(words(paraphrase(s)).filter(t=>!stop.has(t)).map(t=>t.length>4?t.replace(/(?<!s)s$/,''):t));
}
export function scoped(q,passages){
 const map=aliases(passages),issues=[],required=[];
 for(const name of new Set(q.anchors)){
   const row=map.get(name);
   if(row?.names.size>1)issues.push('ambiguous alias');
   required.push([name,...row?.names??[]].map(phrase));
 }
 const direct=/^(?:may|can|must|could) ([\p{L}-]+) (return|deliver|inspect|repair|transfer) (.+?)[?.]?$/u.exec(q.text);
 const selected=passages.filter(p=>{
   const body=phrase(p.text);
   if(direct){
     const [,who,act,object]=direct;
     const target=/ to ([\p{L}-]+)$/u.exec(object)?.[1];
     if(target&&!body.includes(' to '+target+' '))return false;
     const roles=concepts(p.text);
     if(roles.actor&&roles.actor!==who&&!['we','i','they'].includes(who))return false;
     if(roles.actions.length&&!roles.actions.includes(act)&&!q.text.includes(' and '+roles.actions[0]+' '))return false;
   }
   return required.every(group=>group.some(part=>body.includes(part)));
 });
 if(!selected.length&&required.length)issues.push('unmatched subject or object');
 return {issues,allowed:new Set(issues.length?[]:selected),map};
}
