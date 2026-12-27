import {prepare} from './index.mjs'

// The host supplies a synchronous authorization epoch. Bind the reader to the
// same scope and invalidate a prepared snapshot after any permission change.
export function workspace({scope,epoch,readSource,passages}) {
  if(typeof scope!=='string' || !scope.trim() || typeof readSource!=='function')
    throw new TypeError('invalid workspace')
  const initial = epoch(scope)
  if(!Number.isSafeInteger(initial) || initial<0) throw new Error('access denied')
  const review=prepare(passages,{readSource:(id,revision)=>readSource(scope,id,revision)})
  let revoked=false
  function current() {
    if(!revoked) {
      try { revoked = epoch(scope)!==initial } catch { revoked=true }
    }
    return !revoked
  }
  return query=>{
    const denied={hits:[],reasons:['scope-changed']}
    if(!current()) return denied
    const result=review(query)
    return current()?result:denied
  }
}
