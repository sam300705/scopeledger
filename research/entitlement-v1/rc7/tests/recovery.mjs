import {key} from '../../rc6/retrieval/input.mjs'

const fixtures=[
  ['roles','Which team can distribute Finch flyers to Maple?',
    'Linden is permitted to distribute Finch flyers to Maple.',
    'Maple is permitted to distribute Finch flyers to Linden.'],
  ['terms','How many consultations are part of Juniper’s spring plan?',
    'The spring package for Juniper includes six consultations.',
    'The winter package for Juniper includes six consultations.'],
  ['usage','What was Cedar charged for June hosting?',
    'June hosting charge for Cedar was USD 42.',
    'July hosting charge for Cedar was USD 42.'],
  ['rate','How many studio hours does a Birch voucher cover?',
    'Each Birch voucher buys four studio hours.',
    'Each Birch voucher buys four prints.']
]
const fillers=['Poppy rents lockers.','Archives close on Mondays.','Beryl can sign forms.',
  'North issues receipts.','Blue retains photos.','Silver orders are prepaid.']
export const controls=fixtures.flatMap(([family,query,yes,no],i)=>[true,false].map(supported=>{
  const lines=[...fillers,no,'Visitors use the east door.']
  const position=(i*3+1)%6
  if(supported) lines[position]=yes
  const passages=lines.map((text,j)=>({id:'s'+j,revision:'r1',startByte:0,endByte:Buffer.byteLength(text),text}))
  return {family,input:{query,passages,k:3},gold:supported?key(passages[position]):null}
}))

// Require a relevant return on every supported control and no unsupported hit.
// Candidate generation is checked separately because distractors are expected.
export function checkRecovery(retrieve) {
  const misses=[],falseHits=[]
  for(const {family,input,gold} of controls) {
    const hits=retrieve(structuredClone(input))
    if(!Array.isArray(hits)||hits.length>3) throw Error('invalid hit list')
    const keys=new Set(hits.map(key))
    if(keys.size!==hits.length || hits.some(h=>!input.passages.some(p=>key(p)===key(h))))
      throw Error('invalid citation')
    if(gold && !keys.has(gold)) misses.push(family)
    if(!gold && hits.length) falseHits.push(family)
  }
  return {pass:!misses.length&&!falseHits.length,misses,falseHits}
}
