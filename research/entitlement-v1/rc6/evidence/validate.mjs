// The wire is plain data. Do not read accessors or inherited fields.
const id = /^[A-Za-z0-9_-]{1,64}$/;
const text = s => typeof s === 'string' && s.isWellFormed() && s.trim().length > 0;
const range = ['id','revision','startByte','endByte'];
const tuple = x => [x.id,x.revision,x.startByte,x.endByte].join(':');

function fields(x, names) {
  if (!x || typeof x !== 'object' || Object.getPrototypeOf(x) !== Object.prototype ||
      Reflect.ownKeys(x).length !== names.length) return false;
  return names.every(name => {
    const d = Object.getOwnPropertyDescriptor(x,name);
    return d?.enumerable && Object.hasOwn(d,'value');
  });
}

function list(xs, max) {
  if (!Array.isArray(xs) || Object.getPrototypeOf(xs) !== Array.prototype ||
      xs.length > max || Reflect.ownKeys(xs).length !== xs.length+1) return false;
  for (let i=0; i<xs.length; i++) {
    const d = Object.getOwnPropertyDescriptor(xs,i);
    if (!d?.enumerable || !Object.hasOwn(d,'value')) return false;
  }
  return true;
}

function valid(x, passage) {
  return fields(x,passage ? [...range,'text'] : range) &&
    [x.id,x.revision].every(s => typeof s === 'string' && id.test(s)) &&
    Number.isSafeInteger(x.startByte) && x.startByte >= 0 &&
    Number.isSafeInteger(x.endByte) && x.endByte > x.startByte &&
    (!passage || (text(x.text) && Buffer.byteLength(x.text) === x.endByte-x.startByte));
}

// Compare every intersecting run to the prior interval reaching furthest right.
function consistent(passages) {
  const right = new Map();
  for (const p of passages.toSorted((a,b) => a.startByte-b.startByte)) {
    const key = p.id+':'+p.revision;
    const prev = right.get(key);
    const bytes = Buffer.from(p.text);
    if (prev && prev.endByte > p.startByte) {
      const n = Math.min(prev.endByte,p.endByte)-p.startByte;
      if (prev.bytes.compare(bytes,0,n,p.startByte-prev.startByte,
          p.startByte-prev.startByte+n) !== 0) return false;
    }
    if (!prev || p.endByte > prev.endByte) right.set(key,{...p,bytes});
  }
  return true;
}

export const result = (status,...codes) => ({status,reasons:[...new Set(codes)].sort()});
export const hold = (...codes) => result('insufficient',...codes);
export const unclear = (...codes) => result('ambiguous',...codes);
export const complete = () => result('complete');

export function validate(q,hits) {
  if (!fields(q,['query','passages','k']) || !text(q.query) ||
      Buffer.byteLength(q.query)>512 || q.k !== 3 || !list(q.passages,500))
    return hold('INVALID_QUERY');
  const pool = new Map();
  let bytes = 0;
  for (const p of q.passages) {
    if (!valid(p,true) || (bytes+=Buffer.byteLength(p.text))>1048576) return hold('INVALID_PASSAGE');
    pool.set(tuple(p),p);
  }
  if (pool.size!==q.passages.length) return hold('DUPLICATE_PASSAGE');
  if (!consistent(q.passages)) return hold('INCONSISTENT_SOURCE');
  if (!list(hits,3)) return hold('INVALID_HIT');
  if (!hits.length) return hold('NO_HITS');
  if (hits.some(hit=>!valid(hit,false))) return hold('INVALID_HIT');
  const selected = new Set(hits.map(hit=>pool.get(tuple(hit))));
  if (selected.has(undefined)) return hold('UNKNOWN_HIT');
  if (selected.size!==hits.length) return hold('DUPLICATE_HIT');
  // Key order makes diagnostic precedence independent of ranking and pool order.
  return {pool:[...pool.keys()].sort().map(key=>pool.get(key)), selected};
}
