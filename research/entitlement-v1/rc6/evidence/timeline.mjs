import {grammar} from './language.mjs';
import {complete, hold, unclear} from './validate.mjs';

const asOf = '(?: as of {date})?(?: after amendment {ref})?';
export const datedQuestion = grammar([
  ['remaining','how many {unit} (?:remain|are left) for {actor}'+asOf],
  ['remaining',"what is {actor}['’]s remaining {unit} balance"+asOf],
  ['entitlement','how many {unit} are granted to {actor}'+asOf],
  ['entitlement','what is the {unit} allowance for {actor}'+asOf]
]);

export const datedFact = grammar([
  ['base','{actor} (?:has|is granted|receives) {amount} {unit} effective {date}'],
  ['base','(?:base grant|grant) for {actor}: {amount} {unit} effective {date}'],
  ['add','(?:amendment )?adds {amount} {unit} to {ref} for {actor}(?: effective {date})?'],
  ['replace','(?:amendment )?(?:replaces|supersedes) {ref} with {amount} {unit} for {actor}(?: effective {date})?'],
  ['used','{actor} (?:has consumed|consumed|used) {amount} {unit} under {ref}(?: through {date})?'],
  ['used','consumption for {actor}: {amount} {unit} under {ref}(?: through {date})?']
]);

export const temporal = f => ['base','add','replace','used'].includes(f.kind);
const reference = f => f.source.id+'@'+f.source.revision;
const validDate = s => s && !s.startsWith('0000') && Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0,10)===s;

export function timeline(q,facts) {
  if (!q.date) return hold('MISSING_DATE');
  if (!validDate(q.date)) return hold('INVALID_DATE');
  const relevant = facts.filter(f=>f.actor===q.actor && (temporal(f)||f.kind==='grant'));
  if (relevant.some(f=>f.unit===q.unit && !f.date)) return hold('MISSING_DATE');
  if (relevant.some(f=>f.unit===q.unit && !validDate(f.date))) return hold('INVALID_DATE');
  const current = relevant.filter(f=>f.date<=q.date && f.unit===q.unit);
  const bases = current.filter(f=>f.kind==='base');
  if (bases.length>1) return unclear('MULTIPLE_BASES');
  if (!bases.length) {
    if (relevant.some(f=>f.kind==='base' && f.unit!==q.unit)) return hold('UNIT_MISMATCH');
    return hold('MISSING_GRANT');
  }
  const reasons = [];
  let active = bases[0];
  if (!active.selected) reasons.push('MISSING_GRANT');
  const visited = new Set([reference(active)]);
  const changes = current.filter(f=>['add','replace'].includes(f.kind));
  const successors = new Map();
  for (const change of changes) {
    if (successors.has(change.ref)) return unclear('BRANCHED_AMENDMENT');
    successors.set(change.ref, change);
  }
  while (successors.has(reference(active))) {
    const change = successors.get(reference(active));
    if (visited.has(reference(change))) return unclear('CYCLIC_AMENDMENT');
    if (change.date<=active.date) return unclear('AMBIGUOUS_ORDER');
    if (!change.selected) reasons.push(change.kind==='replace'?'SUPERSEDED_TERMS':'MISSING_AMENDMENT');
    visited.add(reference(change));
    active = change;
  }
  if (visited.size!==changes.length+1) return unclear('UNLINKED_AMENDMENT');
  if (q.ref && (active.kind==='base' || reference(active)!==q.ref))
    reasons.push(visited.has(q.ref)?'SUPERSEDED_TERMS':'MISSING_AMENDMENT');

  // An explicit pointer to this chain cannot silently change the actor or dimension.
  for (const f of facts) {
    if (!temporal(f) || !visited.has(f.ref) || f.date>q.date) continue;
    if (f.kind!=='used' && f.actor!==q.actor) return unclear('CONFLICTING_IDENTITY');
    if (f.actor===q.actor && f.unit!==q.unit) return unclear('AMBIGUOUS_UNIT');
  }
  if (q.kind==='remaining') {
    // A cumulative statement must cover the requested day and active revision.
    const totals = current.filter(f=>f.kind==='used' && f.date===q.date);
    const exact = totals.filter(f=>f.ref===reference(active));
    if (new Set(exact.map(f=>f.amount)).size>1) return unclear('OPPOSED_TERMS');
    if (totals.some(f=>f.ref!==reference(active))) {
      if (exact.length) return unclear('CONFLICTING_REVISION');
      reasons.push('STALE_CONSUMPTION');
    }
    if (!exact.some(f=>f.selected)) reasons.push('MISSING_CONSUMPTION');
  }
  return reasons.length ? hold(...reasons) : complete();
}
