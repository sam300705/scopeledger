import {grammar,norm,validDay} from './language.mjs';
import {hold,unclear} from './wire.mjs';

const effective='(?: (?:effective(?: from)?|from|desde|à partir du) :d)?';
const end='(?: under :ref)?(?: (?:through|as of|al|au) :d)?';
const parseChange=grammar([
  ['add','(?:amendment |addendum )?adds :n :u(?: to :ref)? for :a'+effective],
  ['add','(?:amendment|addendum) for :a adds :n :u(?: to :ref)?'+effective],
  ['add',':a (?:receives|gets|is granted|recibe|reçoit) :n (?:additional |extra |más de ):u'+effective],
  ['add','(?:la enmienda añade|el anexo añade) :n :u para :a'+effective],
  ['add',"(?:l'avenant ajoute|avenant :?) :n :u pour :a"+effective],
  ['replace','(?:amendment )?(?:replaces|supersedes) :ref with :n :u for :a'+effective],
  ['replace','(?:amendment )?for :a replaces :ref with :n :u'+effective],
  ['used',':a (?:has used|has consumed|used|consumed|has spent|ha usado|ha consumido|a utilisé|a consommé) :n :u'+end],
  ['used','(?:usage|consumption) for :a: :n :u'+end],
  ['used',':n :u (?:were|have been) (?:used|consumed) by :a'+end]
]);
export function change(line) {
  const f=parseChange(norm(line));
  if (f?.ref) f.ref=line.match(/[A-Za-z0-9_-]+@[A-Za-z0-9_-]+/)?.[0];
  return f;
}
const ref=f=>f.p.id+'@'+f.p.revision;
const group=matches=>new Set(matches.map(f=>f.p));
const count=(rows,key)=>new Set(rows.map(key)).size;

// A required group is one fact, possibly corroborated by several sources.
// Explicit predecessors always bind to the exact case-sensitive revision.
export function chain(q,rows) {
  if (q.d && !validDay(q.d)) return hold('INVALID_DATE');
  const applicable=rows.filter(f=>['grant','unitless','add','replace','used'].includes(f.kind) &&
    f.a===q.a && (q.kind==='remaining'||f.kind!=='used'));
  if (applicable.some(f=>f.d && !validDay(f.d))) return hold('INVALID_DATE');
  const now=applicable.filter(f=>!q.d||!f.d||f.d<=q.d);
  if (now.some(f=>f.kind==='unitless')) return hold('MISSING_UNIT');
  if (!q.u && count(now,f=>f.u)>1) return unclear('AMBIGUOUS_UNIT');
  const facts=now.filter(f=>!q.u||f.u===q.u);
  if (q.d && facts.some(f=>!f.d)) return hold('MISSING_DATE');
  const bases=facts.filter(f=>f.kind==='grant');
  if (!bases.length) return hold('MISSING_GRANT');
  if (count(bases,f=>f.n)>1) return unclear('OPPOSED_TERMS');
  const changes=facts.filter(f=>f.kind==='replace'||f.kind==='add');
  const totals=facts.filter(f=>f.kind==='used');
  const refs=new Set([...bases,...changes].map(ref));
  for (const f of rows) {
    if (!f.ref || !refs.has(f.ref) || (q.d && f.d>q.d)) continue;
    if (f.a!==q.a && f.kind!=='used') return unclear('CONFLICTING_IDENTITY');
    if (f.a===q.a && f.u!==bases[0].u) return unclear('AMBIGUOUS_UNIT');
  }
  let active=bases[0];
  if ((changes.length || totals.some(f=>f.ref)) && count(bases,ref)>1)
    return unclear('MULTIPLE_BASES');
  const groups=[group(bases)];
  const visited=new Set([ref(active)]);
  const successors=new Map();
  for (const c of changes) {
    if (!c.ref && changes.length!==1) return unclear('UNLINKED_AMENDMENT');
    const target=c.ref??ref(active);
    if (successors.has(target)) return unclear('BRANCHED_AMENDMENT');
    successors.set(target,c);
  }
  while (successors.has(ref(active))) {
    const next=successors.get(ref(active));
    if (visited.has(ref(next))) return unclear('CYCLIC_AMENDMENT');
    if (next.d && active.d && next.d<=active.d) return unclear('AMBIGUOUS_ORDER');
    visited.add(ref(next));
    active=next;
    groups.push(group([active]));
  }
  if (visited.size!==changes.length+1) return unclear('UNLINKED_AMENDMENT');
  if (q.ref && (!changes.length || ref(active)!==q.ref))
    return hold(visited.has(q.ref)?'SUPERSEDED_TERMS':'MISSING_AMENDMENT');

  if (q.kind==='remaining') {
    const relevant=totals.filter(f=>!q.d||f.d===q.d);
    if (!relevant.length) return hold('MISSING_USAGE');
    if (relevant.some(f=>f.ref && f.ref!==ref(active))) return unclear('STALE_USAGE');
    if (active.d && relevant.some(f=>f.d && f.d<active.d)) return hold('STALE_USAGE');
    if (count(relevant,f=>f.n)>1) return unclear('OPPOSED_USAGE');
    groups.push(group(relevant));
  }
  return groups;
}
