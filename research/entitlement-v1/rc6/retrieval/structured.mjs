import {datedFact,datedQuestion,temporal} from '../evidence/timeline.mjs'
import {question,statement,clean} from '../evidence/language.mjs'

// Select only facts that can play a role in the parsed question.
// The independent inspector still sees the whole snapshot, including adverse terms.
function relevant(q,f) {
  const sameActor = q.actor === f.actor
  switch(q.kind) {
    case 'remaining':
    case 'entitlement':
      if(!sameActor || !temporal(f) || q.unit!==f.unit || !f.date || f.date>q.date) return false
      return f.kind!=='used' || (q.kind==='remaining' && f.date===q.date)
    case 'permission':
      return sameActor && f.kind==='permission' && q.action===f.action &&
        q.asset===f.asset && q.direction===f.direction && q.party===f.party
    case 'grant':
      return sameActor && f.kind==='grant' && (!q.unit || q.unit===f.unit)
    case 'price':
      return sameActor && f.kind==='price' && (q.unit??'hour')===(f.unit??'hour')
    case 'notice':
      return sameActor && ['notice','cancel'].includes(f.kind) && f.amount &&
        q.asset===f.asset && (!q.unit || q.unit===f.unit)
    case 'cancel':
      return sameActor && q.asset===f.asset && f.kind==='cancel'
    case 'convert':
    case 'rate':
      if(q.actor && sameActor && f.kind==='grant' && q.from===f.unit) return true
      return f.kind==='rate' && q.from===f.from && q.to===f.to
  }
  return false
}

export function parseFacts(text) {
  return text.length>8192 ? [] : text.split(/\r\n?|\n/).map(line=>
    statement(line) ?? datedFact(clean(line).replace(/\.$/,''))).filter(Boolean)
}

export function select(query,index) {
  const q = question(query) ?? datedQuestion(clean(query).replace(/\?$/,''))
  if(!q || !['remaining','entitlement','permission','grant','price','notice','cancel','convert','rate'].includes(q.kind))
    return null
  const options = index.filter(row=>row.facts.some(f=>relevant(q,f)))
  if(!options.length) return null
  if(options.length>3) return []
  return options.sort((a,b)=>a.facts.length-b.facts.length ||
    (a.key<b.key?-1:1)).map(row=>row.hit)
}
