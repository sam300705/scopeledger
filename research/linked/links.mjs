import assert from 'node:assert/strict';
import {check} from '../challenge/check.mjs';
import {calculate,attest} from '../reasoning/ledger.ts';

export function refuse(question){
  return {reason:question,question,raw:null,manual:true,citations:[],covered:null,excess:null,next:'Resolve before review'};
}
export function cite(e,side='support'){
  return {id:e.id,side,start:0,end:[...e.text].length,quote:e.text};
}
const types={releases:'release',converts:'convert',reverses:'reverse',adds:'amend'};
const allowed={release:['hold'],convert:['hold'],reverse:['accept','convert'],amend:['grant'],replace:['term']};
const compare=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
function parse(e){
  const nodes=[];
  function add(key,kind,n,target=null,signed=true){
    const at=e.text.indexOf(key),start=[...e.text.slice(0,at)].length;
    const link=target?e.text.lastIndexOf(target):-1;
    const pos=link>=0?[...e.text.slice(0,link)].length:null;
    nodes.push({key,kind,n,target,signed,id:e.id,start,end:start+key.length,quote:key,
      targetSpan:target?{start:pos,end:pos+target.length,quote:target}:null});
  }
  const grant=/^Signed studio pool (S\d+) grants (\d+) pickups\. Complete register: (.+)\.$/.exec(e.text);
  if(grant){
    add(grant[1],'grant',+grant[2]);
    for(const part of grant[3].split(', ')){
      const m=/^([HC]\d+) (hold|accepted) (\d+)$/.exec(part);
      if(!m||m[1][0]!== (m[2]==='hold'?'H':'C'))return [];
      add(m[1],m[2]==='hold'?'hold':'accept',+m[3]);
    }
  }
  const change=/^Signed ([RCA]\d+) (releases|converts|reverses|adds) (\d+) (from|to) ([HCS]\d+)\.$/.exec(e.text);
  if(change&&(change[2]==='adds')===(change[4]==='to'))
    add(change[1],types[change[2]],+change[3],change[5]);
  const version=/^Signed by (\w+): (V\d+) (?:replaces (V\d+) in full and )?(?:includes|excludes) invoice pages\.$/.exec(e.text);
  if(version){
    add(version[2],version[3]?'replace':'term',1,version[3]);
    nodes.at(-1).issuer=version[1];
  }
  // A dispatch note can locate a hold but does not certify a signed adjustment.
  const register=/pickups? booked \((H\d+(?:\/H\d+)*)\)/i.exec(e.text);
  if(register)for(const key of register[1].split('/'))add(key,'hold',1,null,false);
  const dispatch=/^Dispatch released (H\d+) only\./.exec(e.text);
  if(dispatch)add('Dispatch','release',1,dispatch[1],false);
  return nodes;
}

export function link(p,ranked,expected,{depth=2,limit=6}={}){
  check(p,expected,[]);
  assert(Number.isInteger(depth)&&depth>=0&&depth<=2&&Number.isInteger(limit)&&limit>0&&limit<=6);
  const docs=[...p.evidence].sort(compare),byId=new Map(docs.map(e=>[e.id,e]));
  assert(ranked.every(h=>byId.has(h.id))&&new Set(ranked.map(x=>x.id)).size===ranked.length);
  const original=ranked.slice(0,limit).map(h=>h.id);
  const result={input:expected,original,expanded:[...original],edges:[],nodes:[],rejected:[],truncated:false,read:0};
  if(docs.length>64||docs.some(e=>[...e.text].length>4096)){
    result.truncated=true;result.rejected.push('Visible index budget');return result;
  }
  const {nodes,edges,rejected}=result;
  result.read=docs.length;
  for(const e of docs){
    assert.deepEqual(Object.keys(e).sort(),['effective','id','recorded','text']);
    const facts=parse(e);
    if(facts.some(f=>f.issuer?p.unit!=='page':p.unit!=='pickup')){
      rejected.push('Incompatible unit');continue;
    }
    nodes.push(...facts);
  }
  const named=new Map();
  for(const f of nodes){
    if(named.has(f.key)){rejected.push('Duplicate identity '+f.key);named.set(f.key,null)}
    else named.set(f.key,f);
    if(!Number.isSafeInteger(f.n)||f.n<=0)rejected.push('Unsafe quantity');
  }
  const adjusted=new Set();
  for(const f of nodes.filter(x=>x.target)){
    const parent=named.get(f.target),e=byId.get(f.id);
    const seen=new Set([f.key]);
    let ancestor=parent;
    while(ancestor&&!seen.has(ancestor.key)){seen.add(ancestor.key);ancestor=named.get(ancestor.target)}
    let error;
    if(ancestor)error='Cycle';
    else if(!parent||!named.get(f.key))error='Missing or ambiguous identity';
    else if(!allowed[f.kind].includes(parent.kind)&&!(f.kind==='replace'&&parent.kind==='replace'))error='Wrong parent type';
    else if(f.issuer!==parent.issuer)error='Issuer mismatch';
    else if(e.effective<byId.get(parent.id).effective||e.recorded<byId.get(parent.id).recorded)error='Parent order';
    else if(f.kind!=='amend'&&(adjusted.has(f.target)||f.n>parent.n))error='Repeated or excessive adjustment';
    if(error){rejected.push(error+' '+f.key);continue}
    if(f.kind!=='amend')adjusted.add(f.target);
    edges.push({from:f.id,to:parent.id,relation:f.kind,key:f.key,target:parent.key,authorized:f.signed&&parent.signed});
  }
  const found=new Set(original);
  for(let step=0;step<=depth;step++){
    const next=new Set();
    for(const {from,to} of edges)if(found.has(from)!==found.has(to))next.add(found.has(from)?to:from);
    for(const id of [...next].sort()){
      if(step===depth||found.size>=limit)result.truncated=true;
      else found.add(id);
    }
  }
  result.expanded=[...found];
  return result;
}

export function account(p,graph,ids,prior){
  check(p,graph.input,[]);
  assert(ids.every(id=>graph.expanded.includes(id)));
  if(graph.truncated)return refuse('Can the full linked chain be supplied within the review budget?');
  if(graph.rejected.length)return refuse('Resolve '+graph.rejected.join(', '));
  if(p.unit!=='pickup')return prior;
  const pool=graph.nodes.find(f=>f.kind==='grant');
  if(!pool){
    if(graph.edges.some(e=>!e.authorized)||p.evidence.some(e=>/\b(released|releases|converts|reverses)\b/i.test(e.text)))
      return refuse('Which signed release or conversion identifies the affected booking?');
    return prior;
  }
  const missing=()=>refuse('Can the signed pool, complete usage and every linked adjustment be verified?');
  const m=/^Record (\w+) new pickups?\.$/.exec(p.action);
  if(!m||p.request!==p.action||!Number.isSafeInteger(p.demand)||p.demand<=0||
    !(String(p.demand)===m[1]||'zero one two three four five six seven eight nine ten'.split(' ')[p.demand]===m[1])||
    p.language!=='en'||p.period!=='2026-06 UTC'||graph.nodes.some(f=>!ids.includes(f.id)||!f.signed||f.n>10000))return missing();
  const sources=[...p.evidence].sort(compare);
  if(sources.some(e=>!graph.nodes.some(f=>f.id===e.id)&&
    !/^(?:Archive shelf \w+ is \w+|The delivery envelope is \w+|Delivery pending acceptance)\.$/.test(e.text)))return missing();
  const scope={workspace:'public',project:p.contract,baseline:pool.key,obligation:p.obligation,service:p.unit,
    unit:p.unit,period:p.period,language:p.language,revision:'signed-v1'};
  const facts=graph.nodes.map(f=>({id:f.key,kind:f.kind,n:f.n,source:f.id,version:1,
    start:f.start,end:f.end,quote:f.quote,signed:f.signed,
    ...(['accept','hold','convert'].includes(f.kind)?{identities:Array.from({length:f.n},(_,i)=>f.key+'-'+i)}:{}),
    ...(f.target&&f.kind!=='amend'?{target:f.target}:{})}));
  const book={term:{scope,rule:p.rule,grant:pool.key,start:'2026-06-01T00:00:00.000Z',end:'2026-07-01T00:00:00.000Z',reductions:false},
    sources:sources.map(e=>({...e,version:1,scope})),facts,query:{action:p.action,demand:p.demand,T:p.T,K:p.K}};
  const a=calculate(book,attest(book,'SIMULATED explicit signed complete register'));
  if(a.status!=='calculated')return missing();
  const citations=sources.filter(e=>facts.some(f=>f.source===e.id)).map(e=>
    cite(e,facts.some(f=>f.source===e.id&&f.kind==='convert')?'oppose':'support'));
  return {manual:true,reason:null,raw:a.excess===0?'IN_SCOPE':a.covered===0?'OUT_OF_SCOPE':'PARTIALLY_IN_SCOPE',
    covered:a.covered,excess:a.excess,deficit:a.deficit,arithmetic:a.arithmetic,citations,
    rationale:'Signed pool minus accepted units and open holds leaves '+a.available+'.',next:'Review the signed chain manually.'};
}
