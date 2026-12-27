import {hold,unclear} from './wire.mjs';
import {change,chain} from './timeline.mjs';
import {question,parse,statements,norm,unsafe,duration} from './language.mjs';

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

function assess(q,rows) {
  for (const name of [q.a,q.b].filter(Boolean)) {
    if (differs(rows.filter(f=>f.kind==='identity' && f.a===name),f=>f.b))
      return unclear('CONFLICTING_IDENTITY');
  }
  if (q.kind==='permission') return permission(q,rows);
  if (q.kind==='grant'||q.kind==='remaining') return chain(q,rows);
  if (q.kind==='price') return single(rows.filter(f=>f.kind==='price' && f.a===q.a),
    f=>f.currency+f.n,'MISSING_PRICE');
  if (q.kind==='rate'||q.kind==='conversion') {
    if (q.u===q.t) return hold('UNSUPPORTED_QUERY');
    const rates=rows.filter(f=>f.kind==='rate' && f.u===q.u && f.t===q.t);
    if (rates.some(f=>f.n==='0')) return hold('INVALID_RATE');
    const result=single(rates,f=>f.n,'MISSING_RATE');
    if (result.status || !q.a) return result;
    const source=chain(q,rows);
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
  if (q.ref) q.ref=text.match(/[A-Za-z0-9_-]+@[A-Za-z0-9_-]+/)?.[0];
  const actor=q.a && new RegExp(String.raw`(?<![\p{L}\p{N}_-])`+q.a+String.raw`(?![\p{L}\p{N}_-])`,'u');
  const rows=[], stale=new Set();
  for (const p of pool) {
    if (unsafe(p.text)) continue;
    for (const line of statements(p.text)) {
      if (!line.trim()) continue;
      if (line.length>1024) {
        if (!actor || actor.test(norm(line))) return hold('UNSUPPORTED_LENGTH');
        continue;
      }
      const f=parse(line)??change(line);
      if (f) rows.push({...f,p});
      else {
        const lower=norm(line);
        const risky=/\b(?:supersedes?|amendment|amended|revoked|void|withdrawn|expired|replaces?|overrides?|except|unless|forbidden|prohibited|barred|denied|cannot|not|no longer|cancelled)\b/u;
        if (/\b(?:supersede[sd]?|replace[sd]?|revoked?|expired|withdrawn)\b/u.test(lower))
          for (const id of line.match(/[A-Za-z0-9_-]+@[A-Za-z0-9_-]+/g)??[]) stale.add(id);
        if (actor?.test(lower) && risky.test(lower)) return unclear('UNRESOLVED_CLAUSE');
      }
    }
  }
  const needed=assess(q,rows);
  if (!needed.status && needed.some(set=>[...set].some(p=>stale.has(p.id+'@'+p.revision))))
    return unclear('SUPERSEDED_TERMS');
  return needed;
}
