/** Gross actor/action usage. Input already deduplicated by intake.
 * @param {import('../../contracts/index.js').Act[]} events
 * @param {import('../../v2/index.js').Clause[]} clauses */
export function capacity(events,clauses){
  const ordered=[...events].sort((a,b)=>a.effectiveAt===b.effectiveAt?
    a.sequence-b.sequence:a.effectiveAt<b.effectiveAt?-1:1);
  const exceeded=new Set();
  for(const c of clauses){
    if(c.kind!=='cap') continue;
    let remaining=BigInt(c.maximum);
    for(const a of ordered){
      if(a.effectiveAt<c.effectiveAt || a.actor!==c.actor || a.action!==c.action) continue;
      remaining-=BigInt(Math.abs(a.units));
      if(remaining<0n) exceeded.add(a.id);
    }
  }
  return exceeded;
}
