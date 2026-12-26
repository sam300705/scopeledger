import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {corpus,key} from './audit.mjs'
import {detailed} from './index.mjs'
import {compare} from './paired.mjs'
const rows=corpus()
const read=n=>JSON.parse(readFileSync('raw/'+n+'.json'))
const a=read('rc3').score
for(const name of ['rc3','rc4','rank','explore','rc5']) {
  const {score,stable,sha}=read(name)
  test(name+' pinned results and independent byte checks',()=>{
    assert.equal(sha,name==='rc5'?'4d5f49319b569b01f8123e51ebc3a9f71e667cfa':'2eaa9c4893111758b395d91c96e44a6f5b46fd3b')
    assert(stable)
    let citations=0
    for(const [i,r] of rows.entries()) {
      const result=score.details[i]
      assert.equal(result.error,null)
      for(const h of result.hits) {
        const source=r.sources[h.id+'/'+h.revision]
        const quote=Buffer.from(source).subarray(h.startByte,h.endByte).toString('utf8')
        assert.equal(quote,r.passages.find(p=>key(p)===key(h)).text)
        citations++
      }
    }
    assert.equal(score.metrics.citations,citations)
    let index=0
    assert.deepEqual(detailed(()=>score.details[index++].hits),score)
    assert.deepEqual(compare(a,score,stable,true),read(name+'.paired'))
  })
  test(name+' captured latency order statistics',()=>{
    const time=read(name+'.time')
    assert.equal(time.ms.length,rows.length)
    assert(time.ms.every(t=>Number.isFinite(t) && t>=0))
    time.ms.sort((x,y)=>x-y)
    for(const q of [50,95,99]) assert.equal(time['p'+q],time.ms[Math.ceil(q*rows.length/100)-1])
  })
}
