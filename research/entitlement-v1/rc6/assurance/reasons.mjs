// Separate post-score diagnostic. No replacements or overrides of the inspector.
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
const {prepare}=await import(process.argv[2])
const requests=JSON.parse(readFileSync('queries.json'))
const raw=JSON.parse(readFileSync(process.argv[3]))
const counts=new Map()
for(const [i,q] of requests.entries()){
  const {hits,reasons}=prepare(q.passages)(q.query)
  if(!isDeepStrictEqual(hits,raw[i].hits)) throw Error('diagnostic disagrees')
  const key=JSON.stringify(reasons)
  counts.set(key,(counts.get(key)??0)+1)
}
console.log(JSON.stringify(Object.fromEntries(counts),null,2))
