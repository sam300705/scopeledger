// Run each mode in a separate process. No expected labels or group keys.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual as equal} from 'node:util'

export function capture(fn,...inputs){
  const args=structuredClone(inputs)
  const row={}
  try {
    const value=fn(...args)
    const copy=JSON.parse(JSON.stringify(value))
    if(!equal(copy,value)) throw Error('not JSON data')
    row.value=copy
  } catch(error){
    row.failure=String(error)
  }
  if(!equal(args,inputs)) row.mutation=true
  return row
}

if(import.meta.main){
  const [module,mode,path,probeFile]=process.argv.slice(2)
  if(!['retrieve','trace','inspect'].includes(mode)) throw Error('mode')
  const queries=JSON.parse(readFileSync(new URL('queries.json',import.meta.url)))
  const probes=mode==='inspect'?JSON.parse(readFileSync(probeFile)):null
  const fn=(await import(pathToFileURL(module)))[mode]
  if(typeof fn!=='function') throw Error('missing '+mode)
  const output=queries.map((q,i)=>probes?
    probes[i].map(list=>capture(fn,q,list)):capture(fn,q))
  writeFileSync(path,JSON.stringify(output)+'\n',{flag:'wx'})
}
