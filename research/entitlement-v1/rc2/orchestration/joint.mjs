import {prepare,resolveV2} from '../authority/v2.mjs';
import {canonical,hash,validScope,InputError,proofChecker,shape,utc,id,positive,requireThat as check} from '../../integration/intake.mjs';

/** @type {import('../contracts/index.js').ResolveJoint} */
export const resolveJoint=(access,load)=>{
  if(access?.allowed!==true || !validScope(access.scope)) return {outcome:'unavailable'};
  let input;
  try {input=structuredClone(load());} catch {return {outcome:'unavailable'};}
  try{
    const {p}=prepare(input.base,access.scope);
    check(shape(input,'version base principals quorums') && input.version===3 &&
      Array.isArray(input.principals) && Array.isArray(input.quorums));
    const verify=proofChecker(p.sources);
    /** @param {import('../contracts/index.js').Principal|import('../contracts/index.js').Quorum} t */
    function eligible(t){
      check(utc(t?.recordedAt));
      if(t.recordedAt>p.K) return false;
      check(utc(t.effectiveAt));
      if(t.effectiveAt>p.T) return false;
      check(canonical(t.scope)===canonical(p.scope),'ACCESS');
      check(t.verified===true && id(t.id),'INVALID_PARTY_TERM');
      verify(t.proof);
      return true;
    }
    const principals=input.principals.filter(eligible);
    const rules=input.quorums.filter(eligible);
    const common='id scope effectiveAt recordedAt verified proof ';
    const ids=new Set();
    for(const t of [...principals,...rules]){
      check(!ids.has(t.id),'ID_CONFLICT');
      ids.add(t.id);
    }
    for(const t of principals) check(shape(t,common+'party untilExclusive') && id(t.party) &&
      utc(t.untilExclusive) && t.effectiveAt<t.untilExclusive,'INVALID_BINDING');
    for(const q of rules) check(shape(q,common+'action actorParty signingParty minimum threshold') &&
      id(q.actorParty) && id(q.signingParty) && q.actorParty!==q.signingParty &&
      ['grant','amend','consume','reserve','release','convert','reverse'].includes(q.action) &&
      positive(q.minimum) && positive(q.threshold),'INVALID_QUORUM');
    const base=resolveV2(access,()=>input.base);
    if(base.outcome==='unavailable' || !base.visibleDigest) return base;
    principals.sort((a,b)=>a.id<b.id?-1:1);
    rules.sort((a,b)=>a.id<b.id?-1:1);
    const visibleDigest=hash(canonical({version:3,base:base.visibleDigest,principals,rules}));
    const findings=base.findings.map(f=>{
      const e=p.events.find(a=>a.id===f.event);
      if(!e || f.verdict!=='permitted') return f;
      const bound=principals.filter(t=>t.effectiveAt<=e.effectiveAt && e.effectiveAt<t.untilExclusive);
      const actor=bound.find(t=>t.id===e.actor);
      const signers=bound.filter(t=>e.coSigners.includes(t.id));
      if(!actor || signers.length!==e.coSigners.length)
        return {...f,verdict:/** @type {const} */('unknown'),reason:'PARTY_BINDING'};
      const supporting=[...f.supporting,...actor.proof,...signers.flatMap(s=>s.proof)];
      for(const q of rules){
        if(q.effectiveAt>e.effectiveAt || q.actorParty!==actor.party ||
           q.action!==e.action || Math.abs(e.units)<q.threshold) continue;
        supporting.push(...q.proof);
        if(signers.filter(s=>s.party===q.signingParty).length<q.minimum)
          return {...f,supporting,verdict:/** @type {const} */('unknown'),reason:'PARTY_QUORUM'};
      }
      return {...f,supporting};
    });
    if(base.outcome==='review' && findings.some(f=>f.verdict==='unknown'))
      return {outcome:'clarify',amounts:null,findings,visibleDigest,T:p.T,K:p.K,reason:'PARTY_UNKNOWN',
        question:'Which verified party bindings and co-signatures cover the affected acts?'};
    return {...base,visibleDigest,findings};
  }catch(error){
    if(!(error instanceof InputError)||error.message==='ACCESS') return {outcome:'unavailable'};
    return {outcome:'clarify',amounts:null,findings:[],visibleDigest:null,T:null,K:null,
      reason:error.message,question:'Can the custodian verify the party terms for these cutoffs?'};
  }
};
