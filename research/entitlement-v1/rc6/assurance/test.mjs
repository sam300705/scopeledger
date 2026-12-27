import {execFileSync} from 'node:child_process'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]
const write=(f,x)=>writeFileSync(dir+'/'+f,JSON.stringify(x))
const run=(...args)=>execFileSync(process.execPath,args,{maxBuffer:5000000})
const labels=JSON.parse(readFileSync('labels.json'))
const perfect=labels.map(l=>({hits:l.sets[0]??[]}))
const empty=labels.map(()=>({hits:[]}))
writeFileSync(dir+'/empty.mjs','export function retrieve(q){return []}')
for(const i of [1,2]){
  run('runner.mjs',dir+'/empty.mjs',dir+'/rc3.'+i+'.json')
  assert.deepEqual(JSON.parse(readFileSync(dir+'/rc3.'+i+'.json')),empty)
  write('rc5.'+i+'.json',empty)
  write('rc6.'+i+'.json',perfect)
}
const report=()=>JSON.parse(run('report.mjs',dir))
const good=report()
assert(good.eligibleForReview)
assert.equal(good.rc6.total.complete,720)
assert.deepEqual(good.rc6.comparison.paired.mrr.interval95,[1,1])
assert(!good.rc5.comparison.gates.recall)
write('rc6.2.json',empty)
const bad=report()
assert(!bad.eligibleForReview)
assert.equal(bad.rc6.total.mismatch,2160)
console.log('PASS synthetic runner, metrics, paired intervals, replay veto')

// Each topic sits exactly on all five numerical thresholds.
const queries=JSON.parse(readFileSync('queries.json'))
const seen=new Map()
const base=structuredClone(empty), edge=structuredClone(empty)
const slots=[]
labels.forEach(({family,sets},i)=>{
  const gold=sets[0]??[]
  const kind=Math.min(gold.length,2)
  if(!seen.has(family)) seen.set(family,[[],[],[]])
  const bucket=seen.get(family)[kind]
  const n=bucket.push(i)
  const {text,...wrong}=queries[i].passages.find(p=>!gold.some(g=>g.id===p.id))
  slots[i]=wrong
  if(kind===0){
    if(n===1) edge[i]={hits:[wrong]}
    return
  }
  if(kind===1||n<=11) base[i]=perfect[i]
  if(kind===1&&n<=38 || kind===2&&n<=16)
    edge[i]=kind===1&&n<=12?{hits:[wrong,...gold]}:perfect[i]
})
for(const i of [1,2]){
  write('rc3.'+i+'.json',base)
  write('rc6.'+i+'.json',edge)
}
assert(report().eligibleForReview)
const [neg,single,multi]=seen.values().next().value
for(const i of single.slice(0,9)) edge[i]=empty[i]
edge[neg[1]]={hits:[slots[neg[1]]]}
function checkEdge(){
  for(const i of [1,2]) write('rc6.'+i+'.json',edge)
  return report().rc6.comparison
}
assert.deepEqual(checkEdge().serious,[])
edge[multi[0]]=empty[multi[0]]
edge[neg[2]]={hits:[slots[neg[2]]]}
const below=checkEdge()
assert.equal(below.serious.length,2)
assert(Object.values(below.gates).every(x=>!x))
console.log('PASS inclusive thresholds and strict family regression boundaries')
