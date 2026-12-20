import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read = name => readFileSync(name,'utf8')
const hash = createHash('sha256').update(read('bench/scopechangebench.json')).digest('hex')
assert.equal(hash,read('bench/dataset.sha256').trim())
const results = (dir,name) => JSON.parse(read(dir+'/'+name+'.json'))
const output = 'outputs/scopechangebench'
for (const name of ['test','classification-test','comparison-test']) {
  const reference = results('bench/results',name)
  const actual = results(output,name)
  assert.equal(actual.hash ?? actual.sha256,hash)
  if(name==='test'){
    const ranks = r => r.predictions.map(p=>[p.family,p.id,p.method,p.gold,p.ranked])
    assert.deepEqual(ranks(actual),ranks(reference))
    for(const [method,metrics] of Object.entries(reference.metrics))
      for(const [key,v] of Object.entries(metrics))
        if(!key.endsWith('ms')) assert.equal(actual.metrics[method][key],v)
  } else assert.deepEqual(actual,reference)
}
const paper=read('docs/study/paper.md')
const comparison=results(output,'comparison-test')
for(const [method,m] of Object.entries(comparison.summary)){
  const cells=[m.recall3?.toFixed(4)??'—',m.accuracy.toFixed(2),m.macroF1.toFixed(4),m.citationPrecision.toFixed(3)]
  assert.ok(paper.split('\n').some(row=>row.startsWith('|'+method+' ')&&row.endsWith('|'+cells.join('|')+'|')))
}
const rows=comparison.predictions.filter(p=>p.method==='M3')
const counts=['in_scope','out_of_scope','partially_in_scope','ambiguous','insufficient_evidence'].map(label=>{
  const group=rows.filter(p=>p.expected===label)
  assert.equal(group.length,4)
  return group.filter(p=>p.predicted===label).length
})
assert.deepEqual(counts,[...paper.matchAll(/([■□]{4}) +(\d)$/gm)].map(([,bar,n])=>{
  assert.equal(bar,'■'.repeat(+n)+'□'.repeat(4-n))
  return +n
}))
assert.deepEqual([...read('docs/study/defense.md').matchAll(/^\*\*(\d+)\. /gm)].map(m=>+m[1]),Array.from({length:100},(_,i)=>i+1))
console.log('G19 verified',hash,'M3 correct by class',counts,'100 questions')
