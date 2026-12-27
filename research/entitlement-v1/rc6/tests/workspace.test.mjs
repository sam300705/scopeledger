import test from 'node:test'
import assert from 'node:assert/strict'
import {workspace} from '../retrieval/workspace.mjs'
import {rows} from './fixtures.mjs'

const text='Lin may share files with Mo.'
const query='Can Lin share files with Mo?'
const input={scope:'blue',epoch:()=>1,passages:rows([text]),
  readSource:scope=>scope==='blue'?text:'Mo may share files with Lin.'}

test('scope binding rejects a different original with identical offsets and length',()=>{
  assert.throws(()=>workspace({...input,scope:'red'}))
  assert.equal(workspace(input)(query).hits.length,1)
})
test('denial prevents reads and errors invalidate a prepared snapshot',()=>{
  let reads=0
  assert.throws(()=>workspace({...input,epoch:()=>null,readSource:()=>{reads++;return text}}))
  assert.equal(reads,0)
  let allowed=true
  const review=workspace({...input,epoch:()=>{if(!allowed) throw Error(); return 1}})
  allowed=false
  assert.deepEqual(review(query).hits,[])
  allowed=true
  assert.deepEqual(review(query).hits,[])
})
test('recheck immediately before returning citations',()=>{
  let calls=0
  const review=workspace({...input,epoch:()=>++calls<3?1:2})
  assert.deepEqual(review(query),{hits:[],reasons:['scope-changed']})
})
