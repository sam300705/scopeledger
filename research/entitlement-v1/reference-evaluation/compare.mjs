import {resolve} from './.comparison/integration/resolve.mjs'
import {cases} from './cases.mjs'
import {run,score} from './index.mjs'
import {packet,access} from './fixtures.mjs'

const id=process.argv[2]
if(id==='scope-order'){
 // Post-freeze paired diagnostic. Synthetic caller and disposable local packets only.
 const a=access()
 a.scope.tenant='other'
 for(const change of [{},{version:2}]){
  const p=Object.assign(packet(),change)
  console.log(JSON.stringify(resolve(a,()=>p)))
 }
}else if(id){
 const c=cases.find(c=>c.id===id&&c.expected)
 if(!c)throw Error('Unknown executable ID')
 const {a,p}=c.build()
 console.log(JSON.stringify({score:score(resolve,c),decision:resolve(a,()=>p)},null,2))
}else console.log(JSON.stringify(run(resolve),null,2))
