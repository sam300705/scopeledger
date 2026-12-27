import {features,similarity} from './lexical.mjs'
import {snapshot} from './scope.mjs'
import {validateQuery,key} from '../../rc6/retrieval/input.mjs'

// Dictionary expansion affects ranking only. It cannot certify evidence.
const groups=[
  'grant grants entitled awarded includes included allowance receives package quota allocated allocation concede accorde cuota',
  'usage used consumed remaining remain balance left spent consumption consumido utilisé',
  'rate conversion equals equal per exchange convert worth hourly tarif horaire tarifa',
  'amend amendment rider change adds increase replace replaces modified addendum',
  'send sends sent distribute distributes deliver delivers envoyer envoie enviar envía',
  'allow permitted permission allowed authorize approved peut puede permiso autorisé',
  'fee fees price charged charge charges cost bill payment paid',
  'cancel cancellation terminate termination notice refund',
  'hour hours horas heures','day days jours días','month months mois meses',
  'seat seats places plazas','round rounds revisions','consultation consultations',
  'plan plans drawings planos','voucher vouchers coupon coupons'
]
const alias=new Map(groups.flatMap(g=>g.split(' ').map(w=>[w,g.split(' ')[0]])))
const tokens=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[]
function signals(text) {
  const words=tokens(text)
  const concepts=new Set(words.map(w=>alias.get(w)).filter(Boolean))
  if(/\b(?:hours?|days?|minutes?|seats?|rounds?|weeks?|months?) (?:are |are there )?(?:in|per) (?:a|one|\d+) /.test(words.join(' '))) concepts.add('rate')
  const years=new Set(words.filter(w=>/^(19|20|21)\d\d$/.test(w)))
  const numbers=new Set(words.filter(w=>/^\d+$/.test(w)&&!years.has(w)))
  const ordered=/\b(?:received|receives|from|by)\b/i.test(text) && !/\bfrom .+ to\b/i.test(text)
    ? words.toReversed() : words
  return {concepts,years,numbers,order:new Map(ordered.map((w,i)=>[w,i]))}
}

export function indexPassages(rows) {
  return rows.map(({text,...hit})=>({
    hit:Object.freeze(hit),key:key(hit),features:features(text),...signals(text),
    refs:new Set(text.match(/[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+/g)??[])
  }))
}

function direction(q,p) {
  const shared=[...q.order.keys()].filter(w=>q.features.words.has(w) && p.order.has(w) &&
    !alias.has(w) && !/\d/u.test(w))
  if(shared.length<2) return 0
  const a=shared[0], b=shared.at(-1)
  return Math.sign((q.order.get(b)-q.order.get(a))*(p.order.get(b)-p.order.get(a)))
}

export function rank(query,index) {
  const q={features:features(query),...signals(query)}
  const dependencies=new Set()
  if(q.concepts.has('usage')) for(const c of ['grant','amend','usage']) dependencies.add(c)
  if(q.concepts.has('rate')) dependencies.add('rate')
  if(q.concepts.has('amend')) dependencies.add('grant')
  const candidates=index.map(p=>{
    const lexical=similarity(q.features.words,p.features.words)
    const chars=similarity(q.features.grams,p.features.grams)
    const concept=similarity(q.concepts,p.concepts)
    const year=q.years.size && p.years.size ? (similarity(q.years,p.years)>0?1:-1) : 0
    const rate=q.concepts.has('rate') && p.concepts.has('rate') ? .18 : 0
    const score=rate+.42*lexical+.18*chars+.17*concept+.1*year+
      .06*similarity(q.numbers,p.numbers)+.09*direction(q,p)
    return {p,score}
  })
  const selected=[],wanted=new Set()
  // Promote explicit dependencies and complementary support, without filtering
  // everything when the query grammar is unknown. Ties use immutable hit keys.
  while(selected.length<12 && candidates.length) {
    let best=-Infinity, at=0
    for(const [i,{p,score}] of candidates.entries()) {
      let total=score
      if(wanted.has(p.hit.id+'@'+p.hit.revision)) total+=.45
      for(const c of dependencies) if(p.concepts.has(c)) total+=.16
      if(total>best || (total===best && p.key<candidates[at].p.key)) {
        at=i
        best=total
      }
    }
    const {p}=candidates.splice(at,1)[0]
    selected.push(p.hit)
    for(const ref of p.refs) wanted.add(ref)
    for(const c of p.concepts) dependencies.delete(c)
  }
  return Object.freeze(selected)
}

export function shortlist({query,passages,k}) {
  if(k!==3) return []
  validateQuery(query)
  return rank(query,indexPassages(snapshot(passages)))
}
