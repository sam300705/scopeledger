/** Consumes validated, authorized, retry-collapsed visible acts only.
 * @type {import('../contracts/index.js').Project} */
export const project = (events) => {
  const ordered = [...events].sort((a,b) => a.effectiveAt < b.effectiveAt ? -1 :
    a.effectiveAt > b.effectiveAt ? 1 : a.sequence - b.sequence);
  const holds = new Map(), spends = new Map(), steps = [];
  let granted = 0, held = 0, consumed = 0;
  /** @param {string} reason @returns {{ok:false,reason:string}} */
  const fail = reason => ({ok:false,reason});
  for (const [i,e] of ordered.entries()) {
    const prev = ordered[i-1];
    if (prev && prev.effectiveAt === e.effectiveAt && prev.sequence === e.sequence)
      return fail('ORDER_UNKNOWN');
  }
  for (const e of ordered) {
    const u = e.units;
    if (!Number.isSafeInteger(u) || u===0 || (u<0 && e.action!=="amend")) return fail("INVALID_UNITS");
    switch (e.action) {
      case 'grant':
      case 'amend':
        if (e.action === 'amend' && !steps.length) return fail('MISSING_GRANT');
        granted += u;
        break;
      case 'reserve':
        holds.set(e.id,u);
        held += u;
        break;
      case 'consume':
        spends.set(e.id,u);
        consumed += u;
        break;
      case 'convert':
      case 'release':
        if ((holds.get(e.target) ?? 0) < u) return fail('TARGET_INVALID');
        holds.set(e.target, holds.get(e.target) - u);
        held -= u;
        if (e.action === 'convert') consumed += u;
        break;
      case 'reverse':
        if ((spends.get(e.target) ?? 0) < u) return fail('TARGET_INVALID');
        spends.set(e.target, spends.get(e.target) - u);
        consumed -= u;
        break;
      default: return fail('UNSUPPORTED_ACTION');
    }
    const available = granted - held - consumed;
    if (![granted,held,consumed,available].every(n => Number.isSafeInteger(n) && n >= 0))
      return fail('BALANCE_CONFLICT');
    steps.push({event:e.id,granted,held,consumed,available});
  }
  return steps.length ? {ok:true,steps} : fail('MISSING_GRANT');
}
