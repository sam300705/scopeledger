// Directed annual allowances. Keep issuer, recipient, year, service and unit
// independent. A matching reverse-direction fact cannot supply the grant.
import {annualQuery,yearTerms} from './annual.mjs'
import {norm,unsafe} from '../evidence/language.mjs'
import {key} from '../../rc6/retrieval/input.mjs'

function parseQuestion(s) {
  let m=s.match(/^how many (\S+) (?:of|for) (.+?) (?:does|did) (.+?) (?:grant|allocate|give|provide to) (.+?) (?:in|for) (\d{4})$/u)
  if(m) return {unit:m[1],service:m[2],issuer:m[3],recipient:m[4],year:m[5]}
  m=s.match(/^how many (\S+) (?:of|for) (.+?) (?:does|did) (.+?) (?:receive|get) from (.+?) (?:in|for) (\d{4})$/u)
  if(m) return {unit:m[1],service:m[2],issuer:m[4],recipient:m[3],year:m[5]}
  m=s.match(/^what (?:is|was) (.+?)'s (\d{4}) (?:grant|allocation|allowance) from (.+?) for (.+?) in (\S+)$/u)
  if(m) return {unit:m[5],service:m[4],issuer:m[3],recipient:m[1],year:m[2]}
  return null
}
function parseStatement(s) {
  let m=s.match(/^(?:in |for )?(\d{4})[, :•-]+(.+?)(?: grants| allocates| gives) (.+?) (?:exactly )?(\d+) (\S+) (?:of|for) (.+)$/u)
  if(m) return {year:m[1],issuer:m[2],recipient:m[3],amount:m[4],unit:m[5],service:m[6]}
  m=s.match(/^(.+?) (?:receives|gets) (\d+) (\S+) (?:of|for) (.+?) from (.+?) (?:for|in) (\d{4})$/u)
  if(m) return {year:m[6],issuer:m[5],recipient:m[1],amount:m[2],unit:m[3],service:m[4]}
  m=s.match(/^(.+?) (?:grants|allocates|gives) (.+?) (\d+) (\S+) (?:of|for) (.+?) (?:in|for) (\d{4})$/u)
  if(m) return {year:m[6],issuer:m[1],recipient:m[2],amount:m[3],unit:m[4],service:m[5]}
  return null
}

export function annual(query,shortlist) {
  const q=annualQuery(norm(query.query))??parseQuestion(norm(query.query))
  if(!q) return null
  const amounts=new Set(),keys=new Set()
  for(const p of query.passages) {
    if(unsafe(p.text)) continue
    const s=norm(p.text)
    if(s.length>1024) continue
    const f=yearTerms(s)??parseStatement(s)
    if(!f && [q.issuer,q.recipient,q.year,q.service].every(x=>s.includes(x)))
      return {status:'ambiguous',selected:[],reasons:['UNRESOLVED_TERMS']}
    if(f && Object.keys(q).every(k=>q[k]===f[k])) {
      amounts.add(f.amount)
      keys.add(key(p))
    }
  }
  if(amounts.size>1) return {status:'ambiguous',selected:[],reasons:['CONFLICTING_GRANTS']}
  const hit=shortlist.find(h=>keys.has(key(h)))
  return hit?{status:'complete',selected:[hit],reasons:[]}:
    {status:'insufficient',selected:[],reasons:[keys.size?'OUTSIDE_SHORTLIST':'MISSING_GRANT']}
}
