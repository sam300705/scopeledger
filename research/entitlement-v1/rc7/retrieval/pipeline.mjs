import {snapshot,verifySources} from './scope.mjs'
import {fields,key,validateQuery} from '../../rc6/retrieval/input.mjs'
import {rank,indexPassages} from './shortlist.mjs'

const empty=code=>({shortlist:[],inspection:null,hits:[],reasons:[code]})
export const unavailable=()=>({status:'insufficient',selected:[],reasons:['INSPECTOR_PENDING']})

function checked(result,shortlist) {
  if(!fields(result,['status','selected','reasons'])) throw Error()
  const {status,selected,reasons}=result
  if(!Array.isArray(selected)||!Array.isArray(reasons)) throw Error()
  if(status==='complete') {
    if(!selected.length || selected.length>3 || reasons.length) throw Error()
    const keys=new Set()
    for(const h of selected) {
      if(!fields(h,['id','revision','startByte','endByte'])) throw Error()
      keys.add(key(h))
    }
    const ordered=shortlist.filter(h=>keys.has(key(h)))
    if(ordered.length!==selected.length) throw Error()
    return {status,selected:ordered,reasons:[]}
  }
  if(!['ambiguous','insufficient'].includes(status) || selected.length || !reasons.length ||
     !reasons.every(r=>typeof r==='string' && r.trim())) throw Error()
  return {status,selected:[],reasons:[...new Set(reasons)].sort()}
}

function inspectList(inspect,q,shortlist) {
  let inspection
  try {
    inspection=checked(inspect(q,shortlist),shortlist)
  } catch {
    inspection={status:'insufficient',selected:[],reasons:['INSPECTION_ERROR']}
  }
  return {shortlist,inspection,hits:inspection.selected,reasons:inspection.reasons}
}

export function prepare(passages,inspect,readSource) {
  const rows=snapshot(passages)
  if(readSource) verifySources(rows,readSource)
  const index=indexPassages(rows)
  return query=>{
    validateQuery(query)
    const shortlist=rank(query,index)
    if(!shortlist.length) return empty('NO_CANDIDATES')
    return inspectList(inspect,Object.freeze({query,passages:rows,k:3}),shortlist)
  }
}

export function pipeline(inspect) {
  function trace(q) {
    try {
      if(!fields(q,['query','passages','k']) || q.k!==3) return empty('INVALID_REQUEST')
      validateQuery(q.query)
      return prepare(q.passages,inspect)(q.query)
    } catch {
      return empty('INVALID_REQUEST')
    }
  }
  return {trace,retrieve:q=>trace(q).hits}
}

// Epoch and source readers must come from the authenticated host.
export function bindScope({scope,epoch,readSource,passages},inspect) {
  if(typeof scope!=='string'||!scope.trim()||typeof readSource!=='function') throw Error('Invalid scope')
  const start=epoch(scope)
  if(!Number.isSafeInteger(start)||start<0) throw Error('Denied')
  let review
  function current(){
    try {return epoch(scope)===start} catch {return false}
  }
  function deny(){
    review=null
    return empty('SCOPE_CHANGED')
  }
  review=prepare(passages,inspect,(id,rev)=>{
    if(!current()) throw Error('Revoked')
    return readSource(scope,id,rev)
  })
  return query=>{
    if(!review || !current()) return deny()
    const result=review(query)
    return current()?result:deny()
  }
}
