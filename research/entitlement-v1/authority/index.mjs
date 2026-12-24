/** @param {import('../contracts/index.js').Act} act
 * @param {import('../contracts/index.js').Packet} packet
 * @param {{child:string,withdrawal:string,proof:import('../contracts/index.js').Ref[]}[]} [survival] */
export const authorize = (act, packet, survival=[]) => {
  const supporting = [...act.evidence];
  /** @type {import('../contracts/index.js').Ref[]} */
  const opposing = [];
  /** @param {import('../contracts/index.js').Verdict} verdict @param {string} reason */
  const result = (verdict,reason) => ({event:act.id,verdict,reason,supporting,opposing});
  if (!act.verified) return result('unknown','UNVERIFIED_ACTOR');
  const mandates = new Map(packet.mandates.map(m => [m.id,m]));
  /** @param {import('../contracts/index.js').Mandate} leaf */
  function inspect(leaf) {
    const seen = new Set();
    /** @type {import('../contracts/index.js').Ref[]} */
    const refs = [];
    /** @type {import('../contracts/index.js').Ref[]} */
    const adverse = [];
    /** @param {string} status @param {string} reason */
    const finish = (status,reason) => ({status,reason,refs,adverse});
    let m = leaf, child = "";
    while (true) {
      if (seen.has(m.id)) return finish('uncertain','DELEGATION_CYCLE');
      seen.add(m.id);
      refs.push(...m.proof);
      if (!m.verified) return finish('uncertain','UNVERIFIED_MANDATE');
      if (act.effectiveAt < m.effectiveAt || act.effectiveAt >= m.untilExclusive)
        return finish('inactive','OUTSIDE_VALIDITY');
      for (const w of packet.withdrawals) {
        if (w.mandate !== m.id || w.effectiveAt > act.effectiveAt) continue;
        adverse.push(...w.proof);
        const exception=survival.find(c=>c.child===child && c.withdrawal===w.id);
        if(exception){ refs.push(...exception.proof); continue; }
        if (!w.verified || (w.notice === 'required' && !w.receivedAt))
          return finish('uncertain','NOTICE_UNRESOLVED');
        if (!w.receivedAt || w.receivedAt <= act.effectiveAt)
          return finish('inactive','REVOKED');
      }
      if (m.parent === null) {
        if (m.issuer !== 'ROOT') return finish('uncertain','UNVERIFIED_ROOT');
        return finish('active','VALID_PATH');
      }
      const parent = mandates.get(m.parent);
      if (!parent) return finish('uncertain','MISSING_PARENT');
      if (m.issuer !== parent.actor || !parent.mayDelegate || parent.effect !== 'allow' ||
          m.effect !== 'allow' || parent.action !== m.action || m.maxPerAct > parent.maxPerAct ||
          m.effectiveAt < parent.effectiveAt || m.untilExclusive > parent.untilExclusive ||
          (parent.target !== null && parent.target !== m.target) ||
          !parent.coSigners.every(s => m.coSigners.includes(s))) {
        refs.push(...parent.proof);
        return finish('uncertain','INVALID_DELEGATION');
      }
      child=m.id;
      m = parent;
    }
  }
  let grant = false, denial = false, conflict = false, reason = 'MISSING_MANDATE';
  for (const m of packet.mandates) {
    if (m.actor !== act.actor || m.action !== act.action || (m.target !== null && m.target !== act.target)) continue;
    const path = inspect(m);
    opposing.push(...path.adverse);
    const applicable = Math.abs(act.units) <= m.maxPerAct && m.coSigners.every(s => act.coSigners.includes(s));
    if (path.status !== 'active' || !applicable) {
      opposing.push(...path.refs);
      if (m.effect === 'deny' && applicable && path.status === 'uncertain') conflict = true;
      reason = path.status !== 'active' ? path.reason :
        Math.abs(act.units) > m.maxPerAct ? 'LIMIT_EXCEEDED' : 'MISSING_COSIGNER';
    } else if (m.effect === 'deny') {
      opposing.push(...path.refs);
      if (m.controlling) denial = true;
      else conflict = true;
    } else {
      supporting.push(...path.refs);
      grant = true;
    }
  }
  if (denial) return result('denied','CONTROLLING_BAR');
  if (conflict) return result('unknown','RULE_CONFLICT');
  return grant ? result('permitted','VALID_PATH') : result('unknown',reason);
}
