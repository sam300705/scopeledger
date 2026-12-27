import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import {fields,snapshot,validateQuery,verifySources} from './input.mjs'
import {compile,rank} from './rank.mjs'

// Missing partner code is expected only before integration. Broken imports fail loudly.
const moduleURL = new URL('../evidence/index.mjs',import.meta.url)
const inspector = existsSync(moduleURL) ? createRequire(import.meta.url)('../evidence/index.mjs').inspect : null
const hold = reason => ({hits:[],reasons:[reason]})

export function prepare(passages,{readSource,inspect=inspector}={}) {
  const rows = snapshot(passages)
  if(readSource) verifySources(rows,readSource)
  const index = rows.map(compile)
  return function review(query) {
    validateQuery(query)
    const hits = rank(query,index)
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
