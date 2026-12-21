import {createHash} from 'node:crypto';
import {instant} from '../../features/entitlements/preview';

export type Scope={workspace:string;project:string;baseline:string;obligation:string;service:string;
  language:string;unit:'pickup'|'page'|'revision-round';period:string;revision:string};
export type Source={scope:Scope;id:string;version:number;text:string;effective:string;recorded:string};
export type Fact={id:string;kind:'grant'|'amend'|'accept'|'delivery'|'hold'|'release'|'reverse'|'convert';
  n:number;source:string;version:number;start:number;end:number;quote:string;target?:string;
  signed?:boolean;identities?:string[]};
export type Book={term:{scope:Scope;start:string;end:string;rule:string;grant:string;reductions:boolean};
  query:{action:string;demand:number;T:string;K:string};sources:Source[];facts:Fact[]};
export type Review={supplier:string;fictional:true;complete:boolean;conflicts:string[];snapshot:string};
const check=(condition:unknown)=>{if(!condition)throw Error('Invalid record')};
const text=(v:string)=>typeof v==='string'&&v.trim().length>0;
const positive=(n:number)=>Number.isSafeInteger(n)&&n>0;
const order=(a:{id:string},b:{id:string})=>a.id<b.id?-1:a.id>b.id?1:0;
const same=(a:Scope,b:Scope)=>Object.keys(a).length===Object.keys(b).length&&
  (Object.keys(a) as (keyof Scope)[]).every(k=>a[k]===b[k]);

// Coordinates belong to immutable source revisions. Only replace a version
// once both of its clocks have reached the observation horizon.
export function visible(book:Book){
  const {term,query}=book;
  const {T,K}=query;
  check(instant(T)&&instant(K)&&instant(term.start)&&instant(term.end)&&term.start<=T&&T<term.end);
  const selected=new Map<string,Source>();
  const seen=new Set<string>();
  for(const s of book.sources){
    check(instant(s.effective)&&instant(s.recorded));
    if(s.effective>T||s.recorded>K)continue;
    check(same(s.scope,term.scope)&&text(s.id)&&text(s.text)&&positive(s.version));
    const key=JSON.stringify([s.id,s.version]);
    check(!seen.has(key));seen.add(key);
    const prior=selected.get(s.id);
    if(!prior||s.version>prior.version)selected.set(s.id,s);
  }
  const facts=book.facts.filter(f=>{
    check(book.sources.some(s=>s.id===f.source&&s.version===f.version));
    return selected.get(f.source)?.version===f.version;
  }).sort(order);
  return {term,query,sources:[...selected.values()].sort(order),facts};
}
export const fingerprint=(b:Book)=>createHash('sha256').update(JSON.stringify(visible(b))).digest('hex');
// For explicit fictional fixture preparation only, never to infer completeness.
export function attest(b:Book,supplier:string):Review{
  return {supplier,fictional:true,complete:true,conflicts:[],snapshot:fingerprint(b)};
}
function safe(n:number){check(Number.isSafeInteger(n));return n}
export function calculate(book:Book,review?:Review){
  const {T,K}=book.query;
  const base={manual:true,T,K,rule:book.term.rule};
  const unknown=(status:'invalid'|'missing'|'conflict'|'refused',question:string,conflicts:string[]=[])=>({
    ...base,status,covered:null,excess:null,available:null,deficit:null,question,conflicts,
    missing:[question],accepted:[],excluded:[],support:[],oppose:[],arithmetic:null});
  try{
    const {term,sources,facts,query}=visible(book);
    const {scope}=term;
    check([scope.workspace,scope.project,scope.baseline,scope.obligation,scope.service,scope.language,
      scope.period,scope.revision,term.rule,term.grant].every(text));
    check(['pickup','page','revision-round'].includes(scope.unit)&&typeof term.reductions==='boolean');
    if(!text(query.action)||/\b(cancel|withdraw|never|not|don't)\b/i.test(query.action))
      return unknown('refused','Which single positive action is requested?');
    check(positive(query.demand));
    if(!review||!text(review.supplier)||review.fictional!==true||review.snapshot!==fingerprint(book))
      return unknown('missing','Who can confirm this scope and register at both cutoffs?');
    if(review.conflicts.length)return unknown('conflict','Which term takes precedence?',review.conflicts);
    if(review.complete!==true)return unknown('missing','Can the complete usage and reservation register be supplied?');
    const bySource=new Map(sources.map(s=>[s.id,s]));
    const events=new Map<string,Fact>();
    const identities=new Set<string>();
    const adjusted=new Set<string>();
    const excluded:Fact[]=[],accepted:Fact[]=[],support:Fact[]=[],oppose:Fact[]=[];
    let allowance=0,used=0,held=0;
    const grant=facts.find(f=>f.id===term.grant&&f.kind==='grant');
    if(!grant)return unknown('missing','Which signed grant applies?');
    const opening=bySource.get(grant.source)!;
    for(const f of facts){
      const s=bySource.get(f.source)!;
      check(s.effective>=term.start&&s.effective>=opening.effective&&text(f.id)&&!events.has(f.id));
      check(Number.isInteger(f.start)&&Number.isInteger(f.end)&&f.start>=0&&f.end>f.start&&
        f.end<=[...s.text].length&&text(f.quote)&&[...s.text].slice(f.start,f.end).join('')===f.quote);
      check(positive(f.n)||(f.kind==='amend'&&term.reductions===true&&positive(-f.n)));
      check(['grant','amend','accept','delivery','hold','release','reverse','convert'].includes(f.kind));
      if(['grant','amend','accept','convert','reverse'].includes(f.kind))check(f.signed===true);
      if(['reverse','release','convert'].includes(f.kind))check(text(f.target!));
      else check(f.target===undefined);
      if(['accept','convert','hold'].includes(f.kind)){
        const ids=f.identities!;
        check(Array.isArray(ids)&&ids.length===f.n);
        for(const id of ids){
          check(text(id));
          if(identities.has(id))return unknown('conflict','Which repeated approval or booking is authoritative?',['Repeated unit identity']);
          identities.add(id);
        }
      }else check(f.identities===undefined);
      events.set(f.id,f);
    }
    // Add positive balances before their linked deductions. No dependence on file order.
    for(const f of [...facts].sort((a,b)=>Number(!!a.target)-Number(!!b.target))){
      if(f.kind==='delivery'){excluded.push(f);continue}
      if(f.kind==='grant')check(f.id===grant.id);
      if(f.target){
        const parent=events.get(f.target)!;
        check(parent&&(f.kind==='reverse'?parent.kind==='accept'||parent.kind==='convert':parent.kind==='hold'));
        const original=bySource.get(parent.source)!,current=bySource.get(f.source)!;
        check(!adjusted.has(parent.id)&&parent.n>=f.n&&original.effective<=current.effective&&original.recorded<=current.recorded);
        adjusted.add(parent.id);
      }
      switch(f.kind){
        case 'grant':case 'amend':allowance=safe(allowance+f.n);break;
        case 'accept':used=safe(used+f.n);break;
        case 'reverse':used=safe(used-f.n);break;
        case 'hold':held=safe(held+f.n);break;
        case 'release':held=safe(held-f.n);break;
        case 'convert':held=safe(held-f.n);used=safe(used+f.n);break;
      }
      accepted.push(f);
      (['accept','hold','convert'].includes(f.kind)||f.n<0?oppose:support).push(f);
    }
    check(allowance>=0&&used>=0&&held>=0);
    const net=safe(allowance-safe(used+held)),available=Math.max(0,net),deficit=Math.max(0,-net);
    const covered=Math.min(available,query.demand),excess=query.demand-covered;
    return {...base,status:'calculated' as const,covered,excess,available,deficit,
      arithmetic:{allowance,used,held,net},accepted,excluded,support,oppose,
      question:null,conflicts:[],missing:[],supplier:review.supplier,scope,action:query.action,
      exclusionReason:'Unsigned delivery does not consume accepted capacity.'};
  }catch{return unknown('invalid','Can the source, unit identities and correction links be verified?')}
}
