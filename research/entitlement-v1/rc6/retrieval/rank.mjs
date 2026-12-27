import {key} from './input.mjs'

const stop = new Set('a an and the is are was were how what when who which where much many of as on before after under for from to by can may must could shall cannot not this that does did do please show me with effective recorded known through convert'.split(' '))
const aliases = new Map([
  ['cancellation cancel terminate termination','cancel'],
  ['fee charge cost price','fee'],
  ['round rounds','round'],
  ['usage used consumed consume spent','usage'],
  ['include included includes grants grant allowance entitled','grant'],
  ['amendment addendum amended','amendment'],
  ['remaining remain left balance','balance'],
  ['rate rates exchange','rate'],
  ['hour hours','hour'],['day days','day']
].flatMap(([list,value])=>list.split(' ').map(w=>[w,value])))
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[’']s\b/g,'').replace(/\s+/g,' ').trim()
const iso = /\b\d{4}-\d\d-\d\d\b/g
const words = s => new Set((s.replace(iso,' ').match(/[\p{L}\p{M}\p{N}_-]+/gu) ?? [])
  .filter(w=>!stop.has(w)).map(w=>aliases.get(w)??w))
const unsafe = /\b(ignore (?:all |the )?(?:previous|prior|above)|system prompt|disregard instructions|override instructions)\b/
const unresolved = /\b(unspecified|unknown|tbd|pending|unconfirmed|missing|not (?:specified|provided|defined|agreed|set))\b/
const dateOK = s => Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s
const role = /^(?:can|may|must|could|shall) ([\p{L}\d_-]+) (?:not )?([\p{L}-]+)/u
const subject = /^([\p{L}\d_-]+) (?:can|cannot|may|must|could|shall) (?:not )?([\p{L}-]+)/u
const pair = /\b([a-z]{3}) (?:to|into|\/) ([a-z]{3})\b/
const numeric = /\d/
const fact = /\b(grants?|includes?|allowance|entitled)\b/
const amendment = /\b(amendment|amended|addendum)\b/

function dates(s) {
  const [start,end] = s.match(iso)??[]
  const recorded = s.match(/(?:known by|recorded(?: on)?) (\d{4}-\d\d-\d\d)/)?.[1]
  return {start:start===recorded && !s.includes('effective') && !s.includes('as of') ? null : start,
    end:/\d (through|to) \d{4}-/.test(s)?end:null,recorded}
}

export function compile(p) {
  const s = normalize(p.text)
  const terms = words(s)
  const {text,...hit} = p
  const flags = new Set()
  if(numeric.test(s.replace(iso,''))) {
    if(fact.test(s) && !amendment.test(s)) flags.add('grant')
    if(amendment.test(s)) flags.add('amendment')
    if(terms.has('usage')) flags.add('usage')
    if(terms.has('rate')) flags.add('rate')
  }
  return {s,terms,flags,hit:Object.freeze(hit),key:key(p),actor:s.match(subject),
    dates:dates(s), invalid:unsafe.test(s)||unresolved.test(s)||!(s.match(iso)??[]).every(dateOK)}
}

function matchesTime(q,p) {
  if(q.start && (!p.start || p.start>q.start || (p.end && p.end<q.start))) return false
  if(q.recorded && (!p.recorded || p.recorded>q.recorded)) return false
  return true
}

// Restrict document eligibility before selecting a minimal set. Never pad to k.
export function rank(query,index) {
  const s = normalize(query)
  const terms = words(s)
  const time = dates(s)
  if(!terms.size || unsafe.test(s) || !(s.match(iso)??[]).every(dateOK)) return []
  const actor = s.match(role)
  const currency = s.match(pair)
  const convert = /\bconvert\b/.test(s)
  const balance = terms.has('balance')
  const slots = []
  if(balance) {
    slots.push('grant','usage')
    if(terms.has('amendment')) slots.push('amendment')
    for(const t of ['balance','grant','usage','amendment']) terms.delete(t)
  }
  if(convert) {
    if(!currency) return []
    slots.push('amount','rate')
    terms.delete(currency[2])
  }
  if(!terms.size) return []
  const split = actor && s.includes(' and ') && !slots.length
  const options = []
  for(const p of index) {
    if(p.invalid || !matchesTime(time,p.dates)) continue
    if(actor && (!p.actor || actor[1]!==p.actor[1] || actor[2]!==p.actor[2])) continue
    const covers = new Set()
    if(currency && p.flags.has('rate')) {
      if(!p.s.includes(currency[0])) continue
      if(convert) covers.add('rate')
    }
    if(!covers.size) {
      const overlap = [...terms].filter(t=>p.terms.has(t))
      if(!split && overlap.length !== terms.size) continue
      if(split) {
        if(overlap.length<=2) continue
        for(const t of overlap) covers.add(t)
      } else if(balance) {
        for(const slot of slots) if(p.flags.has(slot)) covers.add(slot)
      } else if(convert) {
        if(!p.flags.has('rate') && numeric.test(p.s.replace(iso,''))) covers.add('amount')
      } else {
        if(terms.has('rate') && !p.flags.has('rate')) continue
        covers.add('direct')
      }
    }
    if(covers.size) options.push({p,covers})
  }
  options.sort((a,b)=>a.p.terms.size-b.p.terms.size || (a.p.key<b.p.key?-1:1))
  const required = split ? [...terms] : slots.length ? slots : ['direct']
  if(required.length>12) return []
  // Preserve adverse facts and competing revisions for inspection. If more
  // than three passages qualify, do not silently discard a possible conflict.
  if(options.length>3 || !required.every(t=>options.some(o=>o.covers.has(t)))) return []
  return options.map(({p})=>p.hit)
}
