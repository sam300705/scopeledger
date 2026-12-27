import {id as validId, check} from '../../rc3/core/intake.mjs'

export const key = p => JSON.stringify([p.id,p.revision,p.startByte,p.endByte])
export function fields(obj,names) {
  if(!obj || Object.getPrototypeOf(obj)!==Object.prototype ||
     Reflect.ownKeys(obj).length!==names.length) return false
  return names.every(name=>{
    const d = Object.getOwnPropertyDescriptor(obj,name)
    return d?.enumerable && Object.hasOwn(d,'value')
  })
}

const string = (s,n) => typeof s === 'string' && s.length <= n &&
  s.isWellFormed() && s.trim() && !s.includes('\0')

export function validateQuery(query) {
  check(string(query,512) && Buffer.byteLength(query)<=512)
}

// Copy data into one authorized snapshot. No shared cache or ambient workspace.
export function snapshot(passages) {
  check(Array.isArray(passages) && passages.length > 0 && passages.length <= 500)
  let budget = 1024 * 1024
  const seen = new Set()
  const rows = []
  for (let i=0;i<passages.length;i++) {
    const p = Object.getOwnPropertyDescriptor(passages,i)?.value
    check(fields(p,['id','revision','startByte','endByte','text']))
    const {id,revision,startByte,endByte,text} = p
    check(validId(id) && validId(revision) && string(text,32768))
    check(Number.isSafeInteger(startByte) && startByte >= 0 &&
      Number.isSafeInteger(endByte) && endByte-startByte === Buffer.byteLength(text))
    budget -= endByte-startByte
    check(budget >= 0 && !seen.has(key(p)))
    seen.add(key(p))
    rows.push(Object.freeze({id,revision,startByte,endByte,text}))
  }
  return Object.freeze(rows)
}

// Resolve against trusted source text when available. Do not slice across UTF-8 boundaries.
export function verifySources(passages, readSource) {
  const sources = new Map()
  for (const p of passages) {
    const revision = JSON.stringify([p.id,p.revision])
    if (!sources.has(revision)) {
      const source = readSource(p.id,p.revision)
      check(typeof source === 'string' && source.isWellFormed())
      sources.set(revision,Buffer.from(source))
    }
    const bytes = sources.get(revision)
    check(p.endByte <= bytes.length && bytes.subarray(p.startByte,p.endByte).equals(Buffer.from(p.text)))
  }
}
