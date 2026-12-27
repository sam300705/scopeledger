// Captain's composition layer. Always invoke the unmodified partner inspector
// with the original pool. Extend only unrecognized question forms.
import {inspect as partner} from '../evidence/index.mjs'
import {unsafe,norm} from '../evidence/language.mjs'
import {key} from '../../rc6/retrieval/input.mjs'
import {annual} from './terms.mjs'

const hold=(reason,status='insufficient')=>({status,selected:[],reasons:[reason]})
const numeric=/^\d+(?:\.\d+)?$/
const context=s=>s.replace(/^(?:the|a|an) /,'').replace(/ (?:package|plan|agreement|bundle)$/,'')
const unit=s=>s.replace(/s$/,'')
const direct='(?:send|share|deliver|distribute|transfer|license|publish|export|issue)'
function request(text) {
  const s=norm(text)
  let m=s.match(new RegExp('^(?:who|which (?:party|team|company|supplier)) (?:may|can|is permitted to|is allowed to) ('+direct+') (.+?) to (.+)$','u'))
  if(m) return {kind:'sender',action:m[1],asset:m[2],recipient:m[3]}
  m=s.match(/^how many (\S+) (?:are )?(?:part of|included in|covered by|in|come with) (.+?)'s (.+)$/u)
  if(m) return {kind:'package',u:unit(m[1]),owner:m[2],scope:context(m[3])}
  m=s.match(/^(?:what|how much) (?:was|is) (.+?) (?:charged|billed|invoiced) for (.+)$/u)
  if(m) return {kind:'bill',owner:m[1],scope:context(m[2])}
  m=s.match(/^how many (.+?) (\S+) (?:does|will) (?:a|an|one|each) (.+?) (?:cover|buy|include|provide)$/u)
  if(m) return {kind:'exchange',scope:context(m[1]),u:unit(m[2]),item:m[3]}
  return null
}

function value(q,s) {
  let m
  switch(q.kind) {
    case 'sender':
      m=s.match(/^(.+?) (may not|must not|cannot|may|can|is permitted to|is authorized to|is allowed to) (\S+) (.+?) to (.+)$/u)
      if(m && m[3]===q.action && m[4]===q.asset && m[5]===q.recipient)
        return /not/.test(m[2])?'conflict':m[1]
      return null
    case 'package':
      m=s.match(/^(.+?) (?:for|of) (.+?) (?:includes|provides|covers|contains) (\S+) (\S+)$/u)
      if(m && context(m[1])===q.scope && m[2]===q.owner && unit(m[4])===q.u) return m[3]
      m=s.match(/^(.+?)'s (.+?) (?:includes|provides|covers|contains) (\S+) (\S+)$/u)
      if(m && context(m[2])===q.scope && m[1]===q.owner && unit(m[4])===q.u) return m[3]
      return null
    case 'bill':
      m=s.match(/^(.+?) (?:charge|fee|invoice|bill) (?:for|to) (.+?) (?:was|is|totaled) ([a-z]{3}) (\d+(?:\.\d+)?)$/u)
      if(m && context(m[1])===q.scope && m[2]===q.owner) return m[3]+' '+m[4]
      m=s.match(/^(.+?) was (?:charged|billed|invoiced) ([a-z]{3}) (\d+(?:\.\d+)?) for (.+)$/u)
      if(m && m[1]===q.owner && context(m[4])===q.scope) return m[2]+' '+m[3]
      return null
    case 'exchange':
      m=s.match(/^(?:one|each|a|an) (.+?) (?:buys|provides|covers|includes|equals) (\S+) (.+?) (\S+)$/u)
      if(m && m[1]===q.item && context(m[3])===q.scope && unit(m[4])===q.u) return m[2]
      return null
  }
}

function supplemental(query,shortlist) {
  const q=request(query.query)
  if(!q) return annual(query,shortlist)
  const values=new Set(),support=new Set()
  for(const p of query.passages) {
    if(p.text.length>1024) return hold('UNSUPPORTED_LENGTH')
    const s=norm(p.text)
    if(unsafe(p.text)) continue
    const v=value(q,s)
    if(!v) {
      const target=q.owner??q.item??q.recipient
      if(s.includes(target) && s.includes(q.scope??q.asset) &&
        /\b(override|withdrawn|cancelled|canceled|replaced|superseded|except|unless|revoked|void|disputed)\b/.test(s))
        return hold('ADVERSE_TERMS','ambiguous')
      continue
    }
    if(v==='conflict'||/\b(if|unless|except|provided|pending|draft|proposed|unapproved|never)\b/.test(s))
      return hold('ADVERSE_TERMS','ambiguous')
    if(['exchange','package'].includes(q.kind) &&
      !numeric.test(v) && !/^(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/.test(v))
      return hold('UNKNOWN_AMOUNT')
    values.add(v)
    support.add(key(p))
  }
  if(values.size>1) return hold('OPPOSED_TERMS','ambiguous')
  const hit=shortlist.find(h=>support.has(key(h)))
  return hit?{status:'complete',selected:[hit],reasons:[]}:hold(support.size?'OUTSIDE_SHORTLIST':'MISSING_SUPPORT')
}

// Normalize only equivalent question phrasing. Keep every passage and offset intact.
function paraphrase(text) {
  return norm(text)
    .replace(/^what is the (\S+) allowance for (.+)$/u,'how many $1 are granted to $2')
    .replace(/^what is (.+?)'s remaining (\S+) balance as of (\d{4}-\d{2}-\d{2})$/u,'how many $2 remain for $1 as of $3')
    .replace(/^what is the rate per hour for (.+)$/u,'what is the hourly rate for $1')
    .replace(/^tiene (.+?) permiso para (.+)$/u,'puede $1 $2')
}

export function inspect(query,shortlist) {
  const result=partner(query,shortlist)
  if(result.status==='insufficient' && result.reasons[0]==='MISSING_PERMISSION' &&
     /^est-ce que [^?]+ peut /u.test(norm(query.query)) && !unsafe(query.query)) {
    // The French question prefix is not part of the actor name. Preserve
    // missing evidence if the same actor and action cannot be established.
    return partner({...query,query:norm(query.query).slice('est-ce que '.length)},shortlist)
  }
  if(result.status!=='insufficient'||result.reasons.length!==1||
     result.reasons[0]!=='UNSUPPORTED_QUERY'||unsafe(query.query)) return result
  const equivalent=paraphrase(query.query)
  if(equivalent!==norm(query.query)) return partner({...query,query:equivalent},shortlist)
  return supplemental(query,shortlist)??result
}
