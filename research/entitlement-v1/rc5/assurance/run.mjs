import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {observe} from './observe.mjs'
import {compare} from './paired.mjs'
const paths={rc3:'rc3/retrieval/index.mjs',rc4:'rc4/retrieve.mjs',rank:'rc4/captain/rank.mjs',
  explore:'rc4/captain/explore.mjs',rc5:'rc5/retrieval/index.mjs'}
const [mode,name]=process.argv.slice(2)
assert(['record','replay'].includes(mode))
mkdirSync('raw',{recursive:true})
function save(file,value) {
  const data=JSON.stringify(value)+'\n'
  if(mode==='record') writeFileSync(file,data,{flag:'wx'})
  else assert(readFileSync(file,'utf8')===data,file+' mismatch')
}
if(name) {
  assert(Object.hasOwn(paths,name))
  process.env.SL5_HOME=resolve('.lab/model')
  const start=performance.now()
  const {retrieve}=await import('./.lab/'+name+'/'+paths[name])
  assert.equal(typeof retrieve,'function')
  const importMs=performance.now()-start
  const {latency,...result}=observe(retrieve)
  const sha=name==='rc5'?'4d5f49319b569b01f8123e51ebc3a9f71e667cfa':'2eaa9c4893111758b395d91c96e44a6f5b46fd3b'
  save('raw/'+name+'.json',{sha,path:paths[name],...result})
  if(mode==='record') save('raw/'+name+'.time.json',{importMs,...latency})
  console.log(name,result.score.report,'stable',result.stable,'p95',latency.p95)
} else {
  const read=n=>JSON.parse(readFileSync('raw/'+n+'.json'))
  for(const n of Object.keys(paths)) {
    const run=spawnSync(process.execPath,['run.mjs',mode,n],{stdio:'inherit'})
    assert.equal(run.status,0,n)
    const result=read(n)
    const paired=compare(read('rc3').score,result.score,result.stable,true)
    save('raw/'+n+'.paired.json',paired)
  }
}
