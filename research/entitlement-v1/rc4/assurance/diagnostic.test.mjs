import test from 'node:test'
import assert from 'node:assert/strict'
import {trial} from './index.mjs'
test('reject proxy at list boundary before cloning',()=>{
  const row={query:'Q',passages:[],gold:[]}
  assert.equal(trial(row,()=>new Proxy([],{})).error,'list')
})
