import {validate, hold, unclear, complete} from './validate.mjs';
import {question, statement, clean} from './language.mjs';

const denied = f => f.sign==='deny' || ['may not','must not','cannot','is forbidden to'].includes(f.mode);
const distinct = (rows,key) => new Set(rows.map(key)).size;
const selected = rows => rows.some(f=>f.selected);
const numeric = s => s.includes('.') ? s.replace(/0+$/,'').replace(/\.$/,'') : s;
const amountKey = f => [numeric(f.amount),f.unit].join(':');

function permission(q, facts) {
  const same = facts.filter(f => f.kind==='permission' && f.action===q.action && f.asset===q.asset);
  const exact = same.filter(f=>f.actor===q.actor && f.direction===q.direction && f.party===q.party);
  if (distinct(exact,denied)>1) return unclear('OPPOSED_TERMS');
  if (selected(exact)) return complete();
  if (q.party && same.some(f=>f.actor===q.party && f.party===q.actor && f.selected))
    return hold('REVERSED_ACTORS');
  if (same.some(f=>f.selected && f.actor!==q.actor)) return hold('ACTOR_MISMATCH');
  return hold('MISSING_PERMISSION');
}

function grant(q, facts) {
  const all = facts.filter(f=>f.kind==='grant' && f.actor===q.actor);
  const rows = all.filter(f=> !q.unit || q.unit===f.unit);
  if (!q.unit && distinct(rows,f=>f.unit)>1) return unclear('AMBIGUOUS_UNIT');
  if (distinct(rows,amountKey)>1) return unclear('OPPOSED_TERMS');
  if (selected(rows)) return complete();
  if (selected(all)) return hold('UNIT_MISMATCH');
  return hold('MISSING_GRANT');
}

function rate(q, facts) {
  if (q.kind==='price') {
    const prices = facts.filter(f=>f.kind==='price' && f.actor===q.actor && (f.unit??'hour')===(q.unit??'hour'));
    if (distinct(prices,f=>f.currency)>1) return unclear('AMBIGUOUS_UNIT');
    if (distinct(prices,f=>numeric(f.price))>1) return unclear('OPPOSED_TERMS');
    return selected(prices) ? complete() : hold('MISSING_RATE');
  }
  const rates = facts.filter(f=>f.kind==='rate' && f.from===q.from && f.to===q.to && numeric(f.amount)!=='0');
  if (distinct(rates,f=>numeric(f.amount))>1) return unclear('OPPOSED_TERMS');
  const reasons = [];
  if (!selected(rates)) reasons.push('MISSING_RATE');
  if (q.actor) {
    const source = grant({actor:q.actor,unit:q.from},facts);
    if (source.status==='ambiguous') return source;
    reasons.push(...source.reasons);
  }
  return reasons.length ? hold(...reasons) : complete();
}

function cancellation(q,facts) {
  const rows = facts.filter(f=>['notice','cancel','silent'].includes(f.kind) &&
    f.actor===q.actor && f.asset===q.asset);
  const modes = rows.filter(f=>f.mode);
  const periods = rows.filter(f=>f.amount && ['hour','day','week','month','minute'].includes(f.unit));
  if (distinct(modes,denied)>1 || distinct(periods,amountKey)>1 ||
      (rows.some(f=>f.kind==='silent') && (periods.length || modes.length)))
    return unclear('OPPOSED_TERMS');
  if (q.kind==='notice') {
    if (selected(periods.filter(f=>!q.unit || f.unit===q.unit))) return complete();
    return hold('MISSING_NOTICE');
  }
  return selected(modes) ? complete() : hold('MISSING_CANCELLATION');
}

function evaluate(q, facts) {
  for (const actor of [q.actor,q.party].filter(Boolean)) {
    const aliases = facts.filter(f=>f.kind==='identity' && f.actor===actor);
    if (distinct(aliases,f=>f.party)>1) return unclear('CONFLICTING_IDENTITY');
  }
  switch(q.kind) {
    case 'permission': return permission(q,facts);
    case 'grant': return grant(q,facts);
    case 'price': case 'rate': case 'convert': return rate(q,facts);
    case 'cancel': case 'notice': return cancellation(q,facts);
    default: return hold('UNSUPPORTED_QUERY');
  }
}

export function inspect(query, rankedHits) {
  try {
    const checked = validate(query,rankedHits);
    if (checked.status) return checked;
    const q = question(query.query);
    if (!q) return hold('UNSUPPORTED_QUERY');
    const facts = [];
    for (const p of checked.pool) {
      const chosen = checked.selected.has(p);
      if (p.text.length>8192) return hold('UNSUPPORTED_EVIDENCE');
      for (const raw of p.text.split(/\r\n?|\n/)) {
        if (!clean(raw)) continue;
        const f = statement(raw);
        if (!f) {
          if (chosen || [q.actor,q.party].some(s=>s && raw.includes(s)))
            return hold('UNSUPPORTED_EVIDENCE');
          continue;
        }
        facts.push({...f,selected:chosen,source:p});
      }
    }
    return evaluate(q,facts);
  } catch {
    return hold('INVALID_INPUT');
  }
}
