import {fields,snapshot,validateQuery,verifySources} from './input.mjs'
import {compile,rank} from './rank.mjs'

import {inspect as inspector} from '../evidence/index.mjs'
import {parseFacts,select} from './structured.mjs'

const hold = reason => ({hits:[],reasons:[reason]})

export function prepare(passages,{readSource,inspect=inspector}={}) {
  const rows = snapshot(passages)
  if(readSource) verifySources(rows,readSource)
  const index = rows.map(p=>({...compile(p),facts:parseFacts(p.text)}))
  return function review(query) {
    validateQuery(query)
    query = query.trim().replace(/\.$/,'')
    const hits = select(query,index) ?? rank(query,index)
    if(!hits.length) return hold('no-complete-match')
    if(!inspect) return hold('inspector-pending')
    try {
      const result = inspect(Object.freeze({query,passages:rows,k:3}),Object.freeze(hits))
      if(!Array.isArray(result?.reasons) || !result.reasons.every(r=>typeof r==='string' && r.trim()))
        return hold('invalid-inspection')
      if(result.status==='complete' && !result.reasons.length) return {hits,reasons:[]}
      return {hits:[],reasons:[...new Set(['needs-review',...result.reasons])].sort()}
    } catch {
      return hold('inspection-failed')
    }
  }
}

export function retrieve(request) {
  try {
    if(!fields(request,['query','passages','k']) || request.k!==3) return []
    validateQuery(request.query)
    return prepare(request.passages)(request.query).hits
  } catch { return [] }
}
