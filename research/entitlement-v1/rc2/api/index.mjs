import {resolve} from '../../integration/resolve.mjs';
import {canonical,hash,validScope,intake} from '../../integration/intake.mjs';
import {prepare,resolveV2} from '../authority/v2.mjs';
import {resolveJoint} from '../orchestration/joint.mjs';
import {inspect,verifySuggestion} from '../evidence/index.mjs';
import {rank} from '../retrieval/index.mjs';
import {reasons} from '../contracts/reasons.mjs';

const unavailable=()=>({outcome:'unavailable'});
const digest=x=>hash(canonical(x));
function freeze(x){
  if(x && typeof x==='object' && !Object.isFrozen(x)){
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}

// Whole input transport budget applies even to hidden records. Never use as a public parser.
export function bounded(input){
  let nodes=0,bytes=0;
  const visit=(v,depth)=>{
    if(depth>18 || ++nodes>80000) throw Error();
    if(typeof v==='string'){
      if(!v.isWellFormed() || (bytes+=Buffer.byteLength(v))>1500000) throw Error();
    }else if(typeof v==='number'){
      if(!Number.isSafeInteger(v)) throw Error();
    }else if(Array.isArray(v)){
      if(v.length>1000) throw Error();
      for(const entry of v) visit(entry,depth+1);
    }else if(v && typeof v==='object'){
      if(Object.getPrototypeOf(v)!==Object.prototype) throw Error();
      for(const key of Object.keys(v)){
        if(key.length>100) throw Error();
        visit(v[key],depth+1);
      }
    }else if(v!==null && typeof v!=='boolean') throw Error();
  };
  visit(input,0);
  return structuredClone(input);
}

// Trusted local read callback returns a session revision and access grant.
export function session(read,load){
  const history=[];
  function request(method,arg){
    try{
      const prior=bounded(read());
      if(prior.allowed!==true||!validScope(prior.scope)||!Number.isSafeInteger(prior.epoch)||prior.epoch<0) return unavailable();
      const x=bounded(load());
      const access={allowed:true,scope:prior.scope};
      const run=x.version===3?resolveJoint:x.version===2?resolveV2:resolve;
      const decision=run(access,()=>x);
      if(decision.outcome==='unavailable') return unavailable();
      let response;
      if(method==='evaluate') response=decision;
      else{
        if(!decision.visibleDigest) return unavailable();
        const p=x.version===1?intake(x,prior.scope):prepare(x.version===3?x.base:x,prior.scope).p;
        if(method==='search') response={matches:rank(inspect(p.sources).spans,arg)};
        else if(method==='suggest') response=verifySuggestion(p.sources,bounded(arg));
        else return unavailable();
      }
      if(canonical(prior)!==canonical(bounded(read()))) return unavailable();
      const entry={previous:history.at(-1)?.digest??null,method,version:x.version,
        outcome:decision.outcome,category:reasons[decision.reason]??'input',
        input:decision.visibleDigest,output:digest(response)};
      history.push(freeze({...entry,digest:digest(entry)}));
      return freeze(response);
    }catch{return unavailable();}
  }
  return {request,audit:()=>history.slice()};
}
export function verifyLog(entries,head){
  let prev=null;
  for(const {digest:actual,...body} of entries){
    if(body.previous!==prev||digest(body)!==actual) return false;
    prev=actual;
  }
  return prev===head;
}
