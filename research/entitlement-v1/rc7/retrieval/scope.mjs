import {fields,verifySources} from '../../rc6/retrieval/input.mjs'
import {check} from '../evidence/wire.mjs'

// Validate the full wire before allocating a search index. The partner validator
// also checks overlap consistency and the 1 MiB aggregate limit.
export function snapshot(passages) {
  if(!Array.isArray(passages)||passages.length<1||passages.length>500)
    throw TypeError('Invalid pool size')
  const first=Object.getOwnPropertyDescriptor(passages,'0')?.value
  if(!fields(first,['id','revision','text','startByte','endByte'])) throw TypeError('Invalid passage')
  const {id,revision,startByte,endByte}=first
  const result=check({query:'validate',k:3,passages},[{id,revision,startByte,endByte}])
  if(result.status) throw TypeError('Invalid source pool')
  return Object.freeze(passages.map(p=>Object.freeze({...p})))
}

export {verifySources}
