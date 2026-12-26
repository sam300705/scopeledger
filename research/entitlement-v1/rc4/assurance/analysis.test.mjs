import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {corpus} from './audit.mjs'
import {trial} from './index.mjs'
import {retrieve} from '../first.mjs'
import a from './rc3.json' with {type:'json'}
import b from './rc4.json' with {type:'json'}
import p from './paired.json' with {type:'json'}
const rows=corpus()
test('no RC3 benchmark prompt reused',()=>{
  const old=new Set(readFileSync(new URL('../../rc3/assurance/cases.jsonl',import.meta.url),'utf8')
    .trim().split('\n').map(s=>JSON.parse(s).query.toLowerCase()))
  assert(!rows.some(r=>old.has(r.query.toLowerCase())))
})
test('diagnose first stage and complete losses',()=>{
  let changed=0,losses=0
  rows.forEach((r,i)=>{
    const x=a.details[i],y=b.details[i]
    assert.deepEqual(trial(r,retrieve).hits,y.hits)
    if(JSON.stringify(x.hits)!==JSON.stringify(y.hits)) changed++
    if(p.pairs[i].coverage<0) {
      assert.equal(x.coverage,1)
      assert.equal(y.hits.length,0)
      losses++
    }
  })
  assert.equal(changed,42)
  assert.equal(losses,21)
})
