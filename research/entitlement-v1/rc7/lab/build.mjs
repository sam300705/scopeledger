import {readFileSync} from 'node:fs'
import {workspace} from '../retrieval/index.mjs'
import {matrix,passages} from '../tests/matrix.mjs'
import {controls} from '../tests/recovery.mjs'
import {key} from '../../rc6/retrieval/input.mjs'

const pick=(family,n)=>matrix('development').filter(r=>r.family===family)[n].query
const cases=[
  ['Named recipient',pick('direction',0)],
  ['Reversed roles',pick('direction',1)],
  ['Conversion rule',pick('rate',0)],
  ['Missing rate',pick('rate',1)],
  ['Linked history',pick('amendment',0)],
  ['Stale usage',pick('amendment',1)],
  ['Billing period',controls.find(c=>c.family==='usage'&&c.gold).input],
  ['Competing permissions',{query:'Can Dani edit drafts?',passages:passages([
    'Dani may edit drafts.', 'Dani may not edit drafts.'
  ])}]
]
const explanations={
  MISSING_RATE:'Supply an explicit rate in the requested direction.',
  REVERSED_ROLES:'The available permission runs in the opposite direction.',
  STALE_USAGE:'The usage record points to a superseded grant. Supply the active revision.',
  OPPOSED_TERMS:'The documents disagree. Ask the owner which terms apply.'
}
const data=cases.map(([label,q])=>{
  const review=workspace({scope:'fictional',epoch:()=>1,passages:q.passages,
    readSource:(_,id,rev)=>q.passages.find(p=>p.id===id&&p.revision===rev)?.text})
  const t=review(q.query)
  return {label,query:q.query,stage:t.inspection?.status??'unavailable',
    candidates:t.shortlist.length,sources:q.passages.length,
    notes:t.reasons.map(code=>explanations[code]??code.replaceAll('_',' ')),
    citations:t.hits.map(h=>q.passages.find(p=>key(p)===key(h)))}
})
const html=readFileSync(new URL('./review.html',import.meta.url),'utf8')
process.stdout.write(html.replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
