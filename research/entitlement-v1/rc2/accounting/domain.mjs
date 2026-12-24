export class Fault extends Error {}
export function requireThat(ok, code='INVALID') {
  if (!ok) throw new Fault(code);
}
export function protect(fn) {
  try { return fn(); }
  catch (e) {
    if (!(e instanceof Fault)) throw e;
    return {ok:false,reason:e.message};
  }
}
export const safe=Number.isSafeInteger;
export const id=x=>typeof x==='string' && /^[A-Za-z0-9_-]{1,96}$/.test(x);
export const utc=x=>typeof x==='string' && x.length===24 && Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString()===x;
export function keys(x,names) {
  requireThat(x && Object.getPrototypeOf(x)===Object.prototype &&
    Object.keys(x).length===names.length && names.every(k=>Object.hasOwn(x,k)));
}
export function dimension(unit,currency) {
  return unit==='minor' ? typeof currency==='string' && /^[A-Z]{3}$/.test(currency)
    : ['round','hour','minute','day'].includes(unit) && currency===null;
}
export function parseQuantity(text,scale) {
  requireThat(typeof text==='string' && text.length<=40 && safe(scale) && scale>=0 && scale<=15);
  const m=/^(0|[1-9][0-9]*)(?:\.([0-9]+))?$/.exec(text);
  requireThat(m && (m[2]?.length??0)<=scale);
  const n=Number(BigInt(m[1]+(m[2]??'').padEnd(scale,'0')));
  requireThat(safe(n) && n>0,'PRECISION');
  return n;
}
export function convertTime(n,from,to,rule) {
  requireThat(safe(n) && n>0 && ['hour','minute','day'].includes(from) &&
    ['hour','minute','day'].includes(to) && from!==to);
  keys(rule,['from','to','numerator','denominator']);
  requireThat(rule.from===from && rule.to===to &&
    [rule.numerator,rule.denominator].every(x=>safe(x)&&x>0));
  const product=BigInt(n)*BigInt(rule.numerator), divisor=BigInt(rule.denominator);
  requireThat(product%divisor===0n && safe(Number(product/divisor)),'PRECISION');
  return Number(product/divisor);
}

export function policy(p) {
  keys(p,['version','ledger','unit','currency','order','expiry','cross','undo','revision']);
  requireThat(p.version==='accounting-2' && id(p.ledger) && id(p.revision) &&
    dimension(p.unit,p.currency) && ['fifo','fefo','explicit'].includes(p.order) &&
    ['expire','capped'].includes(p.expiry) && ['honor','releaseOnly','block'].includes(p.cross) &&
    typeof p.undo==='boolean','POLICY');
}
const basic='id key ledger unit currency at known seq kind n source revision'.split(' ');
export const order=(a,b)=>a.at===b.at ? a.seq-b.seq : a.at<b.at?-1:1;
export function validate(p,e) {
  requireThat(e && id(e.id) && id(e.key) && id(e.source) && id(e.revision) &&
    utc(e.at) && utc(e.known) && safe(e.seq) && e.seq>=0);
  requireThat(e.ledger===p.ledger && e.unit===p.unit && e.currency===p.currency,'DIMENSION');
  requireThat(safe(e.n) && e.n!==0 && (e.n>0 || e.kind==='amend'),'PRECISION');
  if(e.kind==='grant'){
    keys(e,[...basic,'end','carry']);
    requireThat(utc(e.end) && e.at<e.end);
    if(p.expiry==='expire') requireThat(e.carry===null,'POLICY');
    else {
      keys(e.carry,['cap','end']);
      requireThat(safe(e.carry.cap) && e.carry.cap>=0 && utc(e.carry.end) && e.end<e.carry.end);
    }
  } else if(e.kind==='amend') {
    keys(e,[...basic,'target']);
    requireThat(id(e.target));
  } else {
    requireThat(id(e.owner),'OWNER');
    if(['reserve','consume'].includes(e.kind)){
      keys(e,[...basic,'owner','grants']);
      if(p.order==='explicit') requireThat(Array.isArray(e.grants) && e.grants.length>0 &&
        e.grants.every(x=>typeof x==='string' && /^~?[A-Za-z0-9_-]{1,96}$/.test(x)) &&
        new Set(e.grants).size===e.grants.length,'ALLOCATION');
      else requireThat(e.grants===null,'ALLOCATION');
    } else {
      keys(e,[...basic,'owner','target']);
      requireThat(['convert','release','reverse','undoConversion'].includes(e.kind) && id(e.target));
      if(e.kind==='undoConversion') requireThat(p.undo,'POLICY');
    }
  }
}
export const canonical=x=>JSON.stringify(x,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v);
