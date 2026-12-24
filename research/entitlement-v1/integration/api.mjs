// In-process, synthetic-only. No user-supplied identity, network or database adapter.
import {resolve} from './resolve.mjs';
import {resolveV2} from '../v2/resolve.mjs';
import {canonical, hash, intake, proofChecker, shape, validScope} from './intake.mjs';

const unavailable = () => ({outcome:'unavailable'});
const permitted = access => access?.allowed===true && validScope(access.scope);
const fingerprint = value => hash(canonical(value));
const words = text => new Set(text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []);

export function evaluate(access,load){
  if(!permitted(access)) return unavailable();
  try {
    const input=structuredClone(load());
    const run=input.version===2?resolveV2:resolve;
    const decision=run(access,()=>input);
    if(decision.outcome==='unavailable') return unavailable();
    return {decision,audit:{outcome:decision.outcome,reason:decision.reason,
      input:decision.visibleDigest,output:fingerprint(decision)}};
  } catch { return unavailable(); }
}

// Callers provide two complete independently reviewed snapshots, never a forged review.
export function compare(access,before,after){
  let original, revised;
  const left=evaluate(access,()=>original=structuredClone(before()));
  if(!left.decision?.visibleDigest) return unavailable();
  const right=evaluate(access,()=>revised=structuredClone(after()));
  if(!right.decision?.visibleDigest) return unavailable();
  const base=p=>p.version===2?p.packet:p;
  if(original.version!==revised.version || base(original).demand!==base(revised).demand)
    return unavailable();
  const a=left.decision,b=right.decision;
  const ids=new Set([...a.findings,...b.findings].map(f=>f.event));
  const map=r=>new Map(r.findings.map(f=>[f.event,canonical(f)]));
  const x=map(a),y=map(b);
  return {from:left.audit,to:right.audit,
    changed:[...ids].filter(key=>x.get(key)!==y.get(key)).sort(),
    availableDelta:a.amounts && b.amounts?b.amounts.available-a.amounts.available:null};
}

// Retrieval is limited to a separately verified V1 packet. Suggestions are never actions.
function visible(access,load,read){
  if(!permitted(access)) return unavailable();
  try { return read(intake(structuredClone(load()),access.scope)); }
  catch { return unavailable(); }
}
export function search(access,load,query){
  return visible(access,load,p=>{
    if(typeof query!=='string'||query.length>256) return unavailable();
    const terms=words(query);
    return {matches:p.sources.map(s=>{
      const tokens=words(s.text);
      return {sourceId:s.id,revision:s.revision,score:[...terms].filter(t=>tokens.has(t)).length};
    }).filter(s=>s.score>0).sort((a,b)=>b.score-a.score).slice(0,10)};
  });
}
export function checkSuggestion(access,load,candidate){
  return visible(access,load,p=>{
    if(!shape(candidate,'ref') || !candidate.ref) return unavailable();
    const ref=structuredClone(candidate.ref);
    proofChecker(p.sources)([ref]);
    return {status:'requires-human-review',ref};
  });
}
