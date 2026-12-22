import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {project} from '../benchmark-v2/design.mjs';
import {families,assisted} from './corpus.mjs';

const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const clock=n=>'2026-06-'+String(n).padStart(2,'0')+'T12:00:00.000Z';
const sources=new Map();
const gold=new Map();

function span(e,role,quote,offset=e.text.indexOf(quote)){
  assert(offset>=0 && e.text.slice(offset,offset+quote.length)===quote);
  const start=[...e.text.slice(0,offset)].length;
  return {id:e.id,role,start,end:start+[...quote].length,quote};
}

export const challenges=families.flatMap((family,i)=>family.views.map((view,j)=>{
  const id='q'+String(1+i*2+j).padStart(2,'0');
  const [t,k,label,covered,excess,signed,action=family.action]=view;
  const {contract,obligation,unit,rule,demand,prefix=''}=family;
  const request=prefix+action;
  const events=family.events.map(([key,a,b,text])=>({id:key,text,effective:clock(a),recorded:clock(b)}));
  const {T,K,evidence}=project({events},{request,T:clock(t),K:clock(k)});
  const visible={schema:'annotation-v1',language:'en',request,action,start:[...prefix].length,
    end:[...request].length,T,K,contract,obligation,period:'2026-06 UTC',unit,demand,rule};
  const scope=sha([visible,evidence]);
  const map=new Map(evidence.map(e=>[e.id,{...e,id:sha([scope,e.id]).slice(0,24)}]));
  const p={...visible,evidence:[...map.values()]};
  sources.set(id,map);
  const fields=[];
  for(const [key,,,,targets] of family.events){
    if(!map.has(key))continue;
    const e=map.get(key);
    for(const [name,quote] of Object.entries(targets)){
      assert.equal(e.text.indexOf(quote),e.text.lastIndexOf(quote));
      fields.push(span(e,name,quote));
    }
  }
  gold.set(id,fields);
  const citations=signed.split(' ').map(token=>{
    const e=map.get(token.slice(1));
    assert(e,'Hidden reference source');
    return {id:e.id,side:token[0]==='+'?'support':'oppose',start:0,end:[...e.text].length,quote:e.text};
  });
  return {id,family:family.family,p,ref:{label,covered,excess,citations}};
}));

// Literal English source-field recognizer, independent of the retrieval index,
// historical calculation, polarity and label decision. Closed vocabulary v1.
const patterns={
  grant:/\b\w+ (?:English narration pickups included|manual pages per target language)\b/gi,
  used:/\b\w+ (?:pickups? accepted|signed pages)\b/gi,
  held:/\b(?:\w+ pickups? booked|no holds)\b/gi,
  authority:/register is authoritative as known at each cutoff/gi,
  release:/released [A-Z]\d+/gi,
  correction:/void [A-Z]\d+ as duplicate approvals of [A-Z]\d+/gi,
  service:/\b(?:Polish|Romanian|French|German)\b(?= (?:print register|service book))/gi,
  exclusion:/translation of customer invoices is excluded/gi,
  precedence:/\w+ supersedes \w+ in full/gi,
  coverage:/covered without (?:a )?cap/gi,
  warranty:/correction of a verified recording fault is covered separately/gi,
  verification:/\w+ on track \d+/gi,
  gap:/register is (?:incomplete|missing)/gi,
  implicitDate:/since (?:yesterday|last week)/gi,
  unsupported:/unsigned (?:amendment|rider)/gi
};
export function extract(evidence){
  return evidence.flatMap(e=>Object.entries(patterns).flatMap(([role,re])=>
    [...e.text.matchAll(re)].map(m=>span(e,role,m[0],m.index))));
}

export function inventory(){
  return challenges.map(({id,family,p,ref})=>({
    id,family,partition:'public-training',lineage:sha(families.find(f=>f.family===family)),
    packet:sha(p),T:p.T,K:p.K,fields:gold.get(id),ref
  }));
}

async function arithmetic({id,p,ref}){
  const {calculate,attest}=await import('../reasoning/ledger.ts');
  const scope={workspace:'fictional',project:p.contract,baseline:p.contract,obligation:p.obligation,
    service:p.unit,language:p.unit==='pickup'?'English':'Polish',unit:p.unit,period:p.period,revision:'challenge-v1'};
  const facts=assisted[id].map(([key,kind,n,ids,target],i)=>{
    const e=sources.get(id).get(key);
    return {id:'f'+i,source:e.id,version:1,kind,n,signed:true,start:0,end:[...e.text].length,quote:e.text,
      ...(ids?{identities:ids}:{}),...(target!=null?{target:'f'+target}:{})};
  });
  const book={term:{scope,start:'2026-06-01T00:00:00.000Z',end:'2026-07-01T00:00:00.000Z',
    rule:p.rule,grant:'f0',reductions:false},query:{action:p.action,T:p.T,K:p.K,demand:p.demand},
    facts,sources:p.evidence.map(e=>({...e,scope,version:1}))};
  const result=calculate(book,attest(book,'SIMULATED scripted ledger diagnostic'));
  return {id,unit:p.unit,status:result.status,covered:result.covered,excess:result.excess,
    exact:result.covered===ref.covered&&result.excess===ref.excess};
}
export async function audit(){
  const cases=challenges.map(({id,p})=>{
    const expected=gold.get(id),detected=extract(p.evidence);
    const difference=(a,b)=>a.filter(f=>!b.some(x=>sha(x)===sha(f)));
    return {id,expected:expected.length,detected:detected.length,
      misses:difference(expected,detected),unexpected:difference(detected,expected)};
  });
  const sum=k=>cases.reduce((n,c)=>n+c[k],0);
  const expected=sum('expected'),detected=sum('detected');
  const misses=cases.flatMap(c=>c.misses),unexpected=cases.flatMap(c=>c.unexpected);
  const exact=expected-misses.length;
  return {warning:'SIMULATED public source spans. Scripted assistance for arithmetic only. No independent labels.',
    lineages:inventory(),fields:{expected,detected,exact,precision:detected?exact/detected:null,
      recall:expected?exact/expected:null,misses,unexpected},
    arithmetic:await Promise.all(challenges.filter(c=>assisted[c.id]).map(arithmetic)),cases};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=process.argv[2]==='inventory'?inventory():await audit();
  console.log(JSON.stringify(data,null,2));
}
