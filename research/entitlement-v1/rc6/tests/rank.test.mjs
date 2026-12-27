import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,rows} from './fixtures.mjs'
import {checks,passages} from '../../rc4/stress.mjs'
import {prepare,retrieve} from '../retrieval/index.mjs'
import {existsSync} from 'node:fs'

// Probe pre-inspection selection only. Never use this double for release scoring.
const inspect = ()=>({status:'complete',reasons:[]})
const ids = (query,ps)=>prepare(ps,{inspect})(query).hits.map(p=>p.id)
for(const [q,good,bad] of cases) {
  const ps=rows([...good,bad])
  test('supported · '+q,()=>{
    const expected = ps.slice(0,-1).map(p=>p.id)
    const got = ids(q,ps)
    assert.deepEqual(got.toSorted(),expected)
    assert.deepEqual(ids(q,ps.toReversed()),got)
  })
  test('missing · '+q,()=>assert.deepEqual(ids(q,rows([...good.slice(0,-1),bad])),[]))
}
for(const [query,expected] of checks)
  test('RC4 control · '+query,()=>assert.deepEqual(ids(query,passages).sort(),expected))

test('scope snapshots do not share identifiers or follow later mutations',()=>{
  const [q,good,bad] = cases[0]
  const ps = rows(good)
  const a=prepare(ps,{inspect})
  ps[0]=rows([bad])[0]
  const b=prepare(ps,{inspect})
  assert.equal(a(q).hits.length,1)
  assert.equal(b(q).hits.length,0)
  assert.equal(a(q).hits.length,1)
})
test('inspector must be available and explicitly confirm',()=>{
  const [query,good] = cases[0]
  const ps=rows(good)
  for(const fn of [null,()=>null,()=>({status:'complete'}),()=>{throw Error()},
    ()=>({status:'ambiguous',reasons:['actor']}),()=>({status:'insufficient',reasons:[]}),
    (_,hits)=>{hits.pop(); return inspect()}])
    assert.deepEqual(prepare(ps,{inspect:fn})(query).hits,[])
  if(!existsSync(new URL('../evidence/index.mjs',import.meta.url)))
    assert.deepEqual(retrieve({query,passages:ps,k:3}),[])
  for(const input of [null,{query,k:2,passages:ps},{query,k:3,passages:[...ps,...ps]}])
    assert.deepEqual(retrieve(input),[])
})
test('excess alternatives cannot be silently dropped',()=>{
  const [q,good]=cases[0]
  assert.deepEqual(ids(q,rows(Array(4).fill(good[0]))),[])
})
