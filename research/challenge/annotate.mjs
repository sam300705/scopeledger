// Coordinator-only entry point. Serialize only the visible projection for one role.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {labels,validate} from '../annotation/schema.mjs';
import {directory,hash,read,save} from '../annotation/store.mjs';
import {agreement} from '../annotation/agreement.mjs';

const warning='PUBLIC FICTIONAL REHEARSAL — NOT INDEPENDENT HUMAN EVIDENCE';
const digest=x=>hash(JSON.stringify(x));
const instant=s=>typeof s==='string' && new Date(s).toISOString()===s;

function project(id,slot,p){
  assert(['A','B','J'].includes(slot));
  const {schema,language,request,action,start,end,T,K,contract,obligation,period,unit,demand,rule}=p;
  assert(instant(T)&&instant(K)&&Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&
    start>=0&&end<=Array.from(request).length&&start<end&&[...request].slice(start,end).join('')===action);
  const seen=new Set();
  const evidence=p.evidence.map(({id:source,text,effective,recorded})=>{
    assert(source&&!seen.has(source)&&typeof text==='string'&&text.trim()&&
      instant(effective)&&instant(recorded)&&effective<=T&&recorded<=K,'Invalid visible evidence');
    seen.add(source);
    return {id:source,text,effective,recorded};
  });
  const visible={schema,language,request,action,start,end,T,K,contract,obligation,period,unit,demand,rule,evidence};
  return {...visible,id:digest([id,slot]).slice(0,24),slot,version:digest([visible,id,slot])};
}

export function coordinator(root,challenges){
  directory(root);
  const sources=new Map(challenges.map(({id,p})=>[id,p]));
  assert.equal(sources.size,challenges.length);
  function assignment(id,slot){
    assert(sources.has(id),'Unknown challenge');
    const p=project(id,slot,sources.get(id));
    // Recursively revalidate original first passes even when verifying a final decision.
    const parents=slot==='J'?['A','B'].map(s=>verify(id,s)):[];
    p.version=digest([p.version,parents.map(parent=>parent.digest)]);
    const {schema,version,unit}=p;
    const response={schema,id:p.id,slot,version,unit,revision:1,label:null,covered:null,excess:null,
      confidence:null,completeness:null,work:null,exception:'',rationale:'',question:'',next:'',
      elapsedMs:null,submittedAt:null,citations:[]};
    const form={warning,packet:p,labels,response};
    if(parents.length)form.opinions=parents.map(parent=>parent.response);
    return {form,issued:join(root,p.id+'.json'),receipt:join(root,p.id+'.lock.json')};
  }
  function issue(id,slot){
    const {issued,form}=assignment(id,slot);
    save(issued,JSON.stringify(form,null,2)+'\n');
    return issued;
  }
  function check(id,slot){
    const x=assignment(id,slot);
    assert.deepEqual(JSON.parse(read(x.issued)),x.form,'Issued form changed');
    return x;
  }
  function collect(id,slot,original){
    const {form,receipt}=check(id,slot);
    assert(typeof original==='string'&&Buffer.byteLength(original)<=65536);
    validate(form.packet,JSON.parse(original));
    const record={warning,original,formHash:digest(form)};
    save(receipt,JSON.stringify({record,digest:digest(record)}));
    return receipt;
  }
  function verify(id,slot){
    const {form,receipt}=check(id,slot);
    const entry=JSON.parse(read(receipt));
    assert.equal(entry.digest,digest(entry.record),'Changed receipt');
    assert.equal(entry.record.formHash,digest(form),'Different assignment');
    return {digest:entry.digest,response:validate(form.packet,JSON.parse(entry.record.original))};
  }
  function summary(){
    function first(id,slot){
      try{return verify(id,slot).response}
      catch(e){return e.code==='ENOENT'?null:'invalid'}
    }
    return {warning,firstPassOnly:agreement(challenges.map(({id,family})=>({
      id,family,A:first(id,'A'),B:first(id,'B')
    })))};
  }
  return {issue,collect,verify,summary};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [command,id,slot,file]=process.argv.slice(2);
  const {challenges}=await import('./audit.mjs');
  const api=coordinator('outputs/challenge-annotation',challenges);
  switch(command){
    case 'issue':assert(['A','B'].includes(slot));console.log(api.issue(id,slot));break;
    case 'adjudicate':console.log(api.issue(id,'J'));break;
    case 'collect':console.log(api.collect(id,slot,read(file)));break;
    case 'verify':console.log(api.verify(id,slot).digest);break;
    case 'summary':console.log(JSON.stringify(api.summary(),null,2));break;
    default:throw Error('See research/challenge/ANNOTATION.md');
  }
}
