import {readFileSync} from 'node:fs'
import {prepare} from '../retrieval/index.mjs'
import {key} from '../retrieval/input.mjs'
import {rows} from '../tests/fixtures.mjs'

const examples = [
  ['Transfer','May Noor transfer tiles to Ada?', ['Noor may transfer tiles to Ada.']],
  ['Reversed roles','May Noor transfer tiles to Ada?', ['Ada may transfer tiles to Noor.']],
  ['Missing rate',"Convert Orbit's days into hours.", ['Orbit has 4 days.']],
  ['Incomplete history','How many rounds remain for Orbit as of 2026-03-01?',
    ['Orbit has 8 rounds effective 2026-01-01.',
     'Amendment adds 2 rounds to doc-0@r1 for Orbit effective 2026-02-01.']],
  ['Linked history','How many rounds remain for Orbit as of 2026-03-01?',
    ['Orbit has 8 rounds effective 2026-01-01.',
     'Amendment adds 2 rounds to doc-0@r1 for Orbit effective 2026-02-01.',
     'Orbit consumed 7 rounds under doc-1@r1 through 2026-03-01.']],
  ['Effective date','May Noor return lamps as of 2026-03-10?',
    ['Noor may return lamps effective 2026-03-11.']]
]
const reasons = {
  MISSING_RATE:'Supply an explicit conversion rate in the requested direction.',
  MISSING_CONSUMPTION:'Supply a usage total through the requested day for the active amendment.',
  'no-complete-match':'The required evidence could not be matched within three passages.',
  'needs-review':'The available evidence needs a manual check.',
  'inspection-failed':'The evidence check could not finish.',
  'invalid-inspection':'The evidence check returned an invalid response.'
}
const cases = examples.map(([label,query,lines])=>{
  const passages=rows(lines)
  const sources=new Map(passages.map(p=>[key(p),p]))
  const review=prepare(passages,{readSource:(id,r)=>passages.find(p=>p.id===id&&p.revision===r)?.text})
  const result=review(query)
  return {label,query,notes:result.reasons.map(code=>reasons[code]??code.replaceAll('_',' ')),
    citations:result.hits.map(h=>sources.get(key(h)))}
})
const template=readFileSync(new URL('./review.html',import.meta.url),'utf8')
process.stdout.write(template.replace('/*DATA*/',()=>JSON.stringify(cases).replaceAll('<','\\u003c')))
