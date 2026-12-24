import { intake, canonical, hash, validScope, InputError } from './intake.mjs';
import { authorize } from '../authority/index.mjs';
import { project } from '../balance/index.mjs';

/** @type {import('../contracts/index.js').Resolve} */
export const resolve = (access,load) => {
  /** @type {{outcome:'unavailable'}} */
  const unavailable = {outcome:'unavailable'};
  if (access?.allowed !== true || !validScope(access.scope)) return unavailable;
  let input;
  try { input=load(); } catch { return {outcome:'unavailable'}; }
  let p;
  try {
    p = intake(input,access.scope);
  } catch (error) {
    if (!(error instanceof InputError) || error.message === 'ACCESS') return unavailable;
    return {outcome:'clarify',amounts:null,visibleDigest:null,T:null,K:null,findings:[],
      reason:error.message,question:'Can the custodian supply a complete, verified snapshot for these cutoffs?'};
  }
  const findings = p.events.map(event => authorize(event,p));
  return decide(p,findings,hash(canonical(p)));
};

/** @param {import('../contracts/index.js').Packet} p
 * @param {import('../contracts/index.js').Finding[]} findings
 * @param {string} digest
 * @returns {import('../contracts/index.js').Decision} */
export function decide(p,findings,digest) {
  const base = {visibleDigest:digest,T:p.T,K:p.K,findings};
  /** @param {string} reason @param {string} question @param {'clarify'|'refuse'} [outcome] */
  const stop = (reason,question,outcome='clarify') => ({...base,outcome,reason,amounts:null,question});
  if (findings.some(f => f.verdict === 'denied'))
    return stop('AUTH_DENIED','Refer the controlling prohibition to the contract reviewer.','refuse');
  const missing = findings.find(f => f.verdict === 'unknown');
  if (missing) {
    const first=p.events.find(e=>e.id===missing.event);
    const unknown=new Set(findings.filter(f=>f.verdict==='unknown' && f.reason===missing.reason).map(f=>f.event));
    const group=p.events.filter(e=>unknown.has(e.id) && e.action===first?.action &&
      e.actor===first.actor && e.target===first.target);
    const labels=group.map(e=>`${e.id} (${e.effectiveAt.slice(0,10)})`).join(', ');
    return stop('AUTH_UNKNOWN', `Which verified terms establish authority to ${first?.action} for ${labels} under ${p.scope.revision}?`);
  }
  const replay = project(p.events);
  if (!replay.ok) return stop(replay.reason,'Can the reviewer reconcile the event sequence and remaining target units?');
  const available = replay.steps[replay.steps.length-1].available;
  const covered = Math.min(available,p.demand);
  return {...base,outcome:'review',reason:'COMPLETE',steps:replay.steps,
    amounts:{available,covered,excessForReview:p.demand-covered}};
}
