// Trusted plain JSON inputs only. Evidence authenticity is outside this port.
export const text = x => typeof x === 'string' && x.trim().length > 0;
export const safe = Number.isSafeInteger;
export const utc = x => typeof x === 'string' && x.length === 24 &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString() === x;
export const dimensions = 'tenant client project contract revision obligation service unit currency start endExclusive'.split(' ');
export const sameScope = (a,b) => !!a && !!b && dimensions.every(k => a[k] === b[k]);
const exact = (x, keys) => !!x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
const fields = 'id scope effectiveAt recordedAt key actor verified action units sequence target coSigners evidence'.split(' ');
const refFields = 'sourceId revision startByte endByte quote'.split(' ');
export function scopeValid(s) {
  return exact(s,dimensions) && dimensions.every(k => k==='currency' && s[k]===null || text(s[k])) &&
    utc(s.start) && utc(s.endExclusive) && s.start < s.endExclusive;
}
export function actValid(e) {
  return exact(e,fields) && text(e.id) && text(e.key) && text(e.actor) && e.verified === true &&
    text(e.action) && (e.target === null || text(e.target)) &&
    safe(e.units) && safe(e.sequence) && e.sequence >= 0 &&
    utc(e.effectiveAt) && utc(e.recordedAt) &&
    Array.isArray(e.coSigners) && e.coSigners.every(text) &&
    Array.isArray(e.evidence) && e.evidence.length>0 && e.evidence.every(r => exact(r,refFields) &&
      text(r.sourceId) && text(r.revision) && text(r.quote) && safe(r.startByte) &&
      safe(r.endByte) && r.startByte >= 0 && r.endByte > r.startByte);
}
export function order(a,b) {
  if (a.effectiveAt !== b.effectiveAt) return a.effectiveAt < b.effectiveAt ? -1 : 1;
  return a.sequence === b.sequence ? 0 : a.sequence < b.sequence ? -1 : 1;
}
