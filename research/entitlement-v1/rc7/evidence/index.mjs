import {check,hold} from './wire.mjs';
import {requirements} from './rules.mjs';

export function validate(query,shortlist) {
  try { return !check(query,shortlist).status; } catch { return false; }
}

// Each group contains alternative passages for one required fact.
// Enumerate in increasing cardinality, then lexicographic rank order.
function choose(groups, ranked, hits) {
  const masks = groups.map(group=>ranked.reduce((mask,p,i)=>group.has(p)?mask|(1<<i):mask,0));
  if (masks.includes(0)) return hold('OUTSIDE_SHORTLIST');
  const found = [];
  function search(start,left,mask) {
    if (!left) return masks.every(m=>(m&mask)!==0);
    for (let i=start;i<=ranked.length-left;i++) {
      found.push(i);
      if (search(i+1,left-1,mask|(1<<i))) return true;
      found.pop();
    }
    return false;
  }
  for (let size=1;size<=3;size++) {
    if (search(0,size,0))
      return {status:'complete',selected:found.map(i=>({...hits[i]})),reasons:[]};
  }
  return hold('SUPPORT_LIMIT');
}

export function inspect(query,shortlist) {
  try {
    const checked = check(query,shortlist);
    if (checked.status) return checked;
    const groups = requirements(query.query,checked.pool);
    if (groups.status) return groups;
    if (!groups.length) return hold('MISSING_SUPPORT');
    return choose(groups,[...checked.selected],shortlist);
  } catch { return hold('INVALID_INPUT'); }
}
