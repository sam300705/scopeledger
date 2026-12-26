import {detailed} from './index.mjs'
import {isDeepStrictEqual} from 'node:util'
export function observe(retrieve) {
  const ms=[]
  const score=detailed(x=>{
    const t=performance.now()
    try{return retrieve(x)}finally{ms.push(performance.now()-t)}
  })
  const replay=detailed(retrieve)
  const stable=isDeepStrictEqual(score,replay)
  const sorted=[...ms].sort((a,b)=>a-b)
  const percentile=p=>sorted[Math.ceil(ms.length*p)-1]
  return {score,stable,latency:{p50:percentile(.5),p95:percentile(.95),p99:percentile(.99),max:sorted.at(-1),ms},
    ...(stable?{}:{replay})}
}
