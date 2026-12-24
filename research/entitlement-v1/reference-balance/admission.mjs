import {actValid,scopeValid,sameScope,order} from './shape.mjs';

function canonical(event) {
  return JSON.stringify(event, (_,v) => {
    if (v===null || typeof v!=='object' || Array.isArray(v)) return v;
    return Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]));
  });
}

// One visible, pre-authorized scope at a time. Never cache across calls.
export function admit(scope, input) {
  const conflict = {ok:false,reason:'ADMISSION'};
  if (!scopeValid(scope) || !Array.isArray(input)) return conflict;
  const ids = new Map(), keys = new Set(), events = [];
  for (const e of input) {
    if (!actValid(e) || !sameScope(scope,e.scope) || !scopeValid(e.scope)) return conflict;
    const previous = ids.get(e.id);
    if (previous) {
      if (previous.key!==e.key || canonical(previous)!==canonical(e)) return conflict;
      continue;
    }
    if (keys.has(e.key)) return conflict;
    keys.add(e.key);
    ids.set(e.id,e);
    events.push(e);
  }
  events.sort(order);
  if (events.some((e,i)=>i && !order(events[i-1],e))) return conflict;
  return {ok:true,events};
}
