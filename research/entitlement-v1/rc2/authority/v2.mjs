import {capacity} from './capacity.mjs';
import {authorize} from '../../authority/index.mjs';
import {decide} from '../../integration/resolve.mjs';
import {bindScope,intake,canonical,hash,validScope,InputError,proofChecker,shape,utc,id,positive,requireThat as check} from '../../integration/intake.mjs';

const questions=new Map([
  ['MISSING_PROOF','Can the custodian supply the missing verified attestation?'],
  ['BAD_SPAN','Can the custodian verify the source revision, byte range and quoted text?'],
  ['REVISION_GAP','Which prior revision and mandate does the verified continuity instrument carry forward?'],
  ['INVALID_SURVIVAL','Can the reviewer verify notice and a survival provision in force when delegation began?']
]);

const fields = new Map([
  ['cap','actor action maximum'], ['approval','actor action signer threshold'],
  ['survival','child withdrawal'], ['continuity','mandate priorRevision'],
  ['priority','displaced controlling']
]);

/** @param {import('../../v2/index.js').Envelope} envelope
 * @param {import('../../contracts/index.js').Scope} scope */
export function prepare(envelope,scope) {
  bindScope(envelope?.packet,scope);
  if(Array.isArray(envelope.clauses)) for(const c of envelope.clauses){
    if(utc(c?.recordedAt) && c.recordedAt>envelope.packet.K) continue;
    if(utc(c?.effectiveAt) && c.effectiveAt>envelope.packet.T) continue;
    check(validScope(c?.scope) && canonical(c.scope)===canonical(scope),'ACCESS');
  }
  check(shape(envelope,'version packet clauses') && envelope.version===2 && Array.isArray(envelope.clauses));
  const {packet}=envelope;
  const carried = new Map();
  // A past revision is eligible only with an explicit bridge to the current scope.
  const mandates = packet.mandates.map(m=>{
    if (m.recordedAt>packet.K || m.effectiveAt>packet.T || m.scope.revision===scope.revision) return m;
    check(validScope(m.scope) && canonical({...m.scope,revision:scope.revision})===canonical(scope),'REVISION_GAP');
    carried.set(m.id,m.scope.revision);
    return {...m,scope};
  });
  const p=intake({...packet,mandates},scope);
  const verify=proofChecker(p.sources);
  const seen=new Set();
  const byId=new Map(p.mandates.map(m=>[m.id,m]));
  const clauses=envelope.clauses.filter(c=>{
    check(c && utc(c.recordedAt));
    if(c.recordedAt>p.K) return false;
    check(utc(c.effectiveAt));
    if(c.effectiveAt>p.T) return false;
    check(canonical(c.scope)===canonical(scope),'ACCESS');
    check(id(c.id) && !seen.has(c.id) && c.verified===true && fields.has(c.kind) &&
      shape(c,'id scope effectiveAt recordedAt verified proof kind '+fields.get(c.kind)),'INVALID_CLAUSE');
    seen.add(c.id);
    verify(c.proof);
    if(c.kind==='cap' || c.kind==='approval'){
      check(id(c.actor) && ['grant','reserve','consume','release','convert','reverse','amend'].includes(c.action));
      check(c.kind==='cap'?positive(c.maximum):positive(c.threshold)&&id(c.signer)&&c.signer!==c.actor);
    } else if(c.kind==='continuity'){
      check(id(c.priorRevision) && carried.get(c.mandate)===c.priorRevision,'REVISION_GAP');
    } else if(c.kind==='priority'){
      const old=byId.get(c.displaced), next=byId.get(c.controlling);
      check(old && next && old.id!==next.id && old.actor===next.actor && old.action===next.action &&
        old.target===next.target && old.parent===null && next.parent===null && old.issuer==='ROOT' && old.verified && next.issuer==='ROOT' && next.verified &&
        next.effectiveAt<=c.effectiveAt,'PRIORITY_CONFLICT');
    } else if(c.kind==='survival'){
      const child=byId.get(c.child), w=p.withdrawals.find(v=>v.id===c.withdrawal);
      check(child && w && w.verified && (w.notice==='none' || w.receivedAt!==null) && child.parent===w.mandate && child.effectiveAt<w.effectiveAt &&
        c.effectiveAt<=child.effectiveAt,'INVALID_SURVIVAL');
    }
    return true;
  }).sort((a,b)=>a.id<b.id?-1:1);
  for(const [key] of carried) check(clauses.some(c=>c.kind==='continuity' && c.mandate===key),'REVISION_GAP');
  return {p,clauses,carried};
}

/** @type {import('../../v2/index.js').ResolveV2} */
export const resolveV2=(access,load)=>{
  if(access?.allowed!==true || !validScope(access.scope)) return {outcome:'unavailable'};
  let input;
  try { input=load(); } catch { return {outcome:'unavailable'}; }
  try {
    const {p,clauses,carried}=prepare(input,access.scope);
    const exceeded=capacity(p.events,clauses);
    const findings=p.events.map(e=>{
      const active=clauses.filter(c=>c.effectiveAt<=e.effectiveAt);
      const evidence=[...e.evidence];
      const adverse=[];
      let reason='';
      const removed=new Set();
      for(const m of p.mandates) if(carried.has(m.id) && m.actor===e.actor && m.action===e.action && m.effectiveAt<=e.effectiveAt)
        check(active.some(c=>c.kind==='continuity' && c.mandate===m.id),'REVISION_GAP');
      let mandates=p.mandates.filter(m=>!carried.has(m.id) || active.some(c=>c.kind==='continuity' && c.mandate===m.id));
      for(const c of active){
        if(c.kind==='priority' && mandates.some(m=>m.id===c.displaced && m.actor===e.actor && m.action===e.action &&
          (m.target===null || m.target===e.target))){
          const winner=mandates.find(m=>m.id===c.controlling);
          const old=mandates.find(m=>m.id===c.displaced);
          if(!winner || !old || removed.has(old.id) || active.some(x=>x.kind==='priority' && x.displaced===winner.id) ||
            old.effectiveAt>e.effectiveAt || old.untilExclusive<=e.effectiveAt || winner.untilExclusive<=e.effectiveAt || Math.abs(e.units)>winner.maxPerAct ||
            !winner.coSigners.every(s=>e.coSigners.includes(s)) || p.withdrawals.some(w=>w.mandate===winner.id && w.effectiveAt<=e.effectiveAt &&
              (!w.verified || !w.receivedAt || w.receivedAt<=e.effectiveAt)))
            throw new InputError('PRIORITY_CONFLICT');
          // An applicable controlling denial remains subject to ordinary path and withdrawal checks.
          if(old.controlling && old.effect==='deny'){adverse.push(...c.proof);continue;}
          adverse.push(...old.proof);
          removed.add(c.displaced);
          evidence.push(...c.proof);
        }
        if((c.kind==='cap'||c.kind==='approval') && c.actor===e.actor && c.action===e.action){
          evidence.push(...c.proof);
          if(c.kind==='approval' && Math.abs(e.units)>=c.threshold && !e.coSigners.includes(c.signer))
            reason='CONDITIONAL_APPROVAL';
          if(c.kind==='cap' && exceeded.has(e.id)) reason='AGGREGATE_LIMIT';
        }
      }
      mandates=mandates.filter(m=>!removed.has(m.id)).map(m=>{
        const links=active.filter(c=>c.kind==='continuity' && c.mandate===m.id);
        return {...m,proof:[...m.proof,...links.flatMap(c=>c.proof)]};
      });
      const survive=active.filter(c=>c.kind==='survival');
      const f=authorize({...e,evidence},{...p,mandates},survive);
      f.opposing.push(...adverse);
      return reason && f.verdict==='permitted' ? {...f,verdict:/** @type {const} */('unknown'),reason} : f;
    });
    return decide(p,findings,hash(canonical({version:2,p,clauses})));
  } catch(error) {
    if(!(error instanceof InputError) || error.message==='ACCESS') return {outcome:'unavailable'};
    return {outcome:'clarify',reason:error.message,amounts:null,T:null,K:null,visibleDigest:null,findings:[],
      question:questions.get(error.message)??'Which verified instrument establishes the applicable terms for this snapshot?'};
  }
};
