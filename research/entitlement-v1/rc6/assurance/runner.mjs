// Start in a fresh process per port and replay. No label or source reads.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
const [port,out]=process.argv.slice(2)
const queries=JSON.parse(readFileSync(new URL('queries.json',import.meta.url)))
const {retrieve}=await import(pathToFileURL(port))
if(typeof retrieve!=='function') throw Error('missing retrieve')
const results=queries.map(q=>{
  const before=structuredClone(q)
  try{
    const hits=retrieve(q)
    if(!isDeepStrictEqual(q,before)) return {failure:'mutation'}
    const copy=JSON.parse(JSON.stringify(hits))
    if(!isDeepStrictEqual(copy,hits)) return {failure:'non-JSON'}
    return {hits:copy}
  }catch(e){
    return {failure:String(e)}
  }
})
writeFileSync(out,JSON.stringify(results)+'\n',{flag:'wx'})
