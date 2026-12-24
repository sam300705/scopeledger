import { createHash } from 'node:crypto';

/** @param {string} value */
export const hash = value => createHash('sha256').update(value).digest('hex');
/** @param {unknown} value @returns {string} */
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort()
    .map(k => JSON.stringify(k) + ':' + canonical(Reflect.get(value,k))).join(',') + '}';
  return JSON.stringify(value);
}
/** @param {number} n */
export const positive = n => Number.isSafeInteger(n) && n > 0;
/** @param {unknown} x */
const id = x => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(x);
/** @param {unknown} s */
const utc = s => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)
  && Number.isFinite(Date.parse(s)) && new Date(s).toISOString() === s;
/** @param {unknown} x */
const flag = x => typeof x === 'boolean';
/** @param {object} x @param {string} keys */
const shape = (x, keys) => x && Object.getPrototypeOf(x) === Object.prototype &&
  Object.keys(x).sort().join(' ') === keys.split(' ').sort().join(' ') &&
  keys.split(' ').every(k => Object.hasOwn(x,k));
const actions = ['grant','amend','reserve','consume','release','convert','reverse'];
const common = 'id scope effectiveAt recordedAt ';
const fields = {
  sources: 'revision text sha256',
  events: 'key actor verified action units sequence target coSigners evidence',
  mandates: 'actor action effect controlling untilExclusive maxPerAct target parent issuer verified mayDelegate coSigners proof',
  withdrawals: 'mandate verified notice receivedAt proof'
};
/** @param {import('../contracts/index.js').Scope} s */
export function validScope(s) {
  const ids = 'tenant client project contract revision obligation service unit';
  return shape(s, ids + ' currency start endExclusive') && ids.split(' ').every(k => id(Reflect.get(s,k)))
    && (s.currency === null || (typeof s.currency === 'string' && /^[A-Z]{3}$/.test(s.currency)))
    && utc(s.start) && utc(s.endExclusive) && s.start < s.endExclusive;
}
export class InputError extends Error {}
/** @param {unknown} ok */
function requireThat(ok, code = 'INVALID_INPUT') {
  if (!ok) throw new InputError(code);
}

/** Check the trusted inventory boundary before disclosing any diagnostic.
 * @param {import('../contracts/index.js').Packet} p
 * @param {import('../contracts/index.js').Scope} scope */
export function bindScope(p,scope) {
  requireThat(validScope(p?.scope) && canonical(p.scope) === canonical(scope),'ACCESS');
  for (const group of Object.keys(fields)) {
    const rows = Reflect.get(p,group);
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (utc(p.K) && utc(row?.recordedAt) && row.recordedAt > p.K) continue;
      if (utc(p.T) && utc(row?.effectiveAt) && row.effectiveAt > p.T) continue;
      requireThat(validScope(row?.scope),'ACCESS');
      const s=row.scope;
      // Only mandate applicability can vary within the trusted contract and period.
      const bound=group==='mandates' ? {...s,project:scope.project,service:scope.service,
        obligation:scope.obligation,revision:scope.revision} : s;
      requireThat(canonical(bound)===canonical(scope),'ACCESS');
    }
  }
}

/** @param {import('../contracts/index.js').Packet} p @param {import('../contracts/index.js').Scope} scope */
export function intake(p, scope) {
  bindScope(p,scope);
  requireThat(shape(p,'version policy scope T K demand sources events mandates withdrawals review'));
  requireThat(p.version === 1 && p.policy === 'synthetic-v1', 'UNSUPPORTED_VERSION');
  requireThat(utc(p.T) && utc(p.K) && scope.start <= p.T && p.T < scope.endExclusive && positive(p.demand));
  const r = p.review;
  requireThat(shape(r,'complete T K recordedAt rule precedence inventory') && r.complete === true &&
    r.T === p.T && r.K === p.K && utc(r.recordedAt) && r.recordedAt <= p.K, 'INCOMPLETE');
  const visible = {...p};
  for (const [group, extra] of Object.entries(fields)) {
    const rows = Reflect.get(p,group);
    requireThat(Array.isArray(rows));
    const byId = new Map();
    for (const row of rows) {
      requireThat(row && utc(row.recordedAt));
      if (row.recordedAt > p.K) continue;
      requireThat(utc(row.effectiveAt));
      if (row.effectiveAt > p.T) continue;
      requireThat(canonical(row.scope) === canonical(scope), 'MANDATE_SCOPE');
      requireThat(shape(row, common + extra) && id(row.id));
      if (byId.has(row.id)) {
        requireThat(group === 'events' && canonical(byId.get(row.id)) === canonical(row), 'ID_CONFLICT');
      }
      byId.set(row.id,{...row});
    }
    Reflect.set(visible,group,[...byId.values()].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }
  const proof = proofChecker(visible.sources);
  for (const ref of [r.rule,r.precedence,r.inventory]) proof([ref]);
  for (const m of [...visible.events,...visible.mandates]) {
    requireThat(id(m.actor) && flag(m.verified) && actions.includes(m.action) &&
      (m.target === null || id(m.target)) && Array.isArray(m.coSigners) &&
      m.coSigners.every(id) && !m.coSigners.includes(m.actor) &&
      new Set(m.coSigners).size === m.coSigners.length);
  }
  const keys = new Set();
  for (const e of visible.events) {
    requireThat(e.effectiveAt >= scope.start && id(e.key) && Number.isSafeInteger(e.sequence) &&
      e.sequence >= 0 && positive(Math.abs(e.units)) && typeof e.units === 'number' &&
      (e.action === 'amend' || e.units > 0) &&
      (['release','reverse','convert'].includes(e.action) === (e.target !== null)));
    requireThat(!keys.has(e.key),'KEY_CONFLICT');
    keys.add(e.key);
    proof(e.evidence);
  }
  for (const m of visible.mandates) {
    requireThat(id(m.issuer) && (m.parent === null || id(m.parent)) &&
      ['allow','deny'].includes(m.effect) && flag(m.controlling) && flag(m.mayDelegate) &&
      utc(m.untilExclusive) && m.effectiveAt < m.untilExclusive && positive(m.maxPerAct));
    proof(m.proof);
  }
  const ids = new Set(visible.mandates.map(m => m.id));
  for (const w of visible.withdrawals) {
    requireThat(ids.has(w.mandate) && flag(w.verified) && ['none','required'].includes(w.notice) &&
      (w.receivedAt === null || (w.notice === 'required' && utc(w.receivedAt))));
    if (w.receivedAt && w.receivedAt > p.K) w.receivedAt = null;
    proof(w.proof);
  }
  return visible;
}

/** @param {import('../contracts/index.js').Source[]} records */
export function proofChecker(records) {
  const sources = new Map();
  for (const s of records) {
    requireThat(id(s.revision) && typeof s.text === 'string' && s.text.isWellFormed() &&
      s.text.trim() && hash(s.text) === s.sha256,'BAD_SOURCE');
    sources.set(s.id,s);
  }
  /** @param {import('../contracts/index.js').Ref[]} refs */
  function proof(refs) {
    requireThat(Array.isArray(refs) && refs.length,'MISSING_PROOF');
    const seen = new Set();
    for (const ref of refs) {
      requireThat(shape(ref,'sourceId revision startByte endByte quote'), 'BAD_SPAN');
      const {sourceId,revision,startByte:a,endByte:b,quote} = ref;
      const s = sources.get(sourceId);
      requireThat(s && s.revision === revision && Number.isSafeInteger(a) && positive(b) &&
        a >= 0 && a < b && b <= Buffer.byteLength(s.text) && typeof quote === 'string' &&
        quote.isWellFormed() && Buffer.from(s.text).subarray(a,b).equals(Buffer.from(quote)), 'BAD_SPAN');
      const key = canonical(ref);
      requireThat(!seen.has(key), 'BAD_SPAN');
      seen.add(key);
    }
  }
  return proof;
}
export { shape, id, utc, requireThat };
