import {hold,unclear} from './wire.mjs';
import {question,parse,norm,unsafe,duration,validDay} from './language.mjs';

export const group=rows=>new Set(rows.map(f=>f.p));
export const differs=(rows,key)=>new Set(rows.map(key)).size>1;
function single(rows,key,reason) {
  if (!rows.length) return hold(reason);
  return differs(rows,key) ? unclear('OPPOSED_TERMS') : [group(rows)];
}

function permission(q,rows) {
  const same=rows.filter(f=>f.kind==='permission' && f.v===q.v && f.x===q.x);
  const exact=same.filter(f=>f.a===q.a && f.b===q.b && f.dir===q.dir);
  if (!exact.length && q.b && same.some(f=>f.a===q.b && f.b===q.a)) return hold('REVERSED_ROLES');
  return single(exact,f=>f.negative,'MISSING_PERMISSION');
}

function grant(q,rows) {
  const all=rows.filter(f=>f.kind==='grant' && f.a===q.a);
  if (q.d && !validDay(q.d)) return hold('INVALID_DATE');
  if (all.some(f=>f.d && !validDay(f.d))) return hold('INVALID_DATE');
  if (q.d && all.some(f=>!f.d && (!q.u||q.u===f.u))) return hold('MISSING_DATE');
  const current=all.filter(f=>!q.d || f.d<=q.d);
  if (!q.u && differs(current,f=>f.u)) return unclear('AMBIGUOUS_UNIT');
  const match=current.filter(f=>!q.u||q.u===f.u);
  if (rows.some(f=>f.kind==='unitless' && f.a===q.a)) return hold('MISSING_UNIT');
  return single(match,f=>f.n,'MISSING_GRANT');
}

function assess(q,rows) {
  for (const name of [q.a,q.b].filter(Boolean)) {
    if (differs(rows.filter(f=>f.kind==='identity' && f.a===name),f=>f.b))
      return unclear('CONFLICTING_IDENTITY');
  }
  if (q.kind==='permission') return permission(q,rows);
  if (q.kind==='grant') return grant(q,rows);
  if (q.kind==='price') return single(rows.filter(f=>f.kind==='price' && f.a===q.a),
    f=>f.currency+f.n,'MISSING_PRICE');
  if (q.kind==='rate'||q.kind==='conversion') {
    if (q.u===q.t) return hold('UNSUPPORTED_QUERY');
    const rates=rows.filter(f=>f.kind==='rate' && f.u===q.u && f.t===q.t);
    if (rates.some(f=>f.n==='0')) return hold('INVALID_RATE');
    const result=single(rates,f=>f.n,'MISSING_RATE');
    if (result.status || !q.a) return result;
    const source=grant(q,rows);
    return source.status ? source : [...source,...result];
  }
  if (q.kind==='cancel'||q.kind==='notice') {
    const terms=rows.filter(f=>['cancel','notice','silent'].includes(f.kind) && f.a===q.a && f.x===q.x);
    const rights=terms.filter(f=>f.mode);
    const periods=terms.filter(f=>f.n);
    if (periods.some(f=>!duration(f.u)||f.negative)) return hold('UNSUPPORTED_NOTICE');
    if (differs(rights,f=>f.negative)||differs(periods,f=>f.n+f.u)||
        (terms.some(f=>f.kind==='silent') && (rights.length||periods.length))) return unclear('OPPOSED_TERMS');
    return q.kind==='cancel' ? single(rights,f=>f.negative,'MISSING_CANCELLATION') :
      single(periods.filter(f=>!q.u||f.u===q.u),f=>f.n,'MISSING_NOTICE');
  }
  return hold('UNSUPPORTED_QUERY');
}

export function requirements(text,pool) {
  const q=question(text);
  if (!q || unsafe(text)) return hold('UNSUPPORTED_QUERY');
  const rows=[];
  for (const p of pool) {
    if (unsafe(p.text)) continue;
    for (const line of p.text.split(/[\r\n]+|(?<=[.!?])\s+/u)) {
      if (!line.trim() || line.length>1024) continue;
      const f=parse(line);
      if (f) rows.push({...f,p});
    }
  }
  return assess(q,rows);
}
