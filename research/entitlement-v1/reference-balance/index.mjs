import {actValid, scopeValid, sameScope, order} from './shape.mjs';

const MAX = 9007199254740991n;
/** @param {string} reason @returns {{ok:false, reason:string}} */
const fail = reason => ({ok:false, reason});
const correction = new Set(['release','convert','reverse']);

/** @type {import('../contracts/index.d.ts').Project} */
export function project(events) {
  if (!Array.isArray(events) || !events.length) return fail('NO_GRANT');
  const scope = events[0]?.scope;
  const ids = new Set(), keys = new Set();
  let invalid = false, mismatch = false, duplicate = false;
  for (const e of events) {
    if (!actValid(e)) { invalid = true; continue; }
    if (!sameScope(scope,e.scope) || !scopeValid(e.scope) ||
        e.effectiveAt < scope.start || e.effectiveAt >= scope.endExclusive) mismatch = true;
    if (ids.has(e.id) || keys.has(e.key)) duplicate = true;
    ids.add(e.id);
    keys.add(e.key);
  }
  if (invalid) return fail('INVALID_ACT');
  if (mismatch) return fail('SCOPE');
  if (duplicate) return fail('IDENTITY');
  const sorted = events.toSorted(order);
  if (sorted.some((e,i) => i && !order(sorted[i-1],e))) return fail('ORDER');
  if (sorted[0].action !== 'grant') return fail('NO_GRANT');

  const holds = new Map(), direct = new Map(), steps = [];
  let g=0n, h=0n, c=0n, a=0n;
  for (const {id,action,units,target} of sorted) {
    const q = BigInt(units);
    if (q===0n || (q<0n && action!=='amend')) return fail('UNITS');
    if (correction.has(action)) {
      const pool = action==='reverse' ? direct : holds;
      const residual = pool.get(target);
      if (residual===undefined || q>residual) return fail('TARGET');
      pool.set(target,residual-q);
    } else if (target!==null) return fail('TARGET');

    switch (action) {
      case 'grant':
      case 'amend': g+=q; a+=q; break;
      case 'reserve': holds.set(id,q); a-=q; h+=q; break;
      case 'consume': direct.set(id,q); a-=q; c+=q; break;
      case 'release': h-=q; a+=q; break;
      case 'convert': h-=q; c+=q; break;
      case 'reverse': c-=q; a+=q; break;
      default: return fail('ACTION');
    }
    if (g!==a+h+c || g>MAX || g<0n || a<0n || h<0n || c<0n) return fail('BALANCE');
    steps.push(Object.freeze({event:id,granted:Number(g),held:Number(h),
      consumed:Number(c),available:Number(a)}));
  }
  Object.freeze(steps);
  return Object.freeze({ok:true,steps});
}
