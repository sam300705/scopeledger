import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {split,initialize,evaluate} from '../experiments/entitlements.mjs'
const entries=[['grant',6],['consume',4],['reverse',1],['reserve',2],['release',1],['amend',3,2,5]]
  .map(([kind,units,at=1,recorded=1])=>({kind,units,at,recorded,evidence:'reviewed'}))
test('event and knowledge horizons, reversals and limits',()=>{
  assert.equal(split(entries,7,1,5).included,2)
  assert.equal(split(entries,7,3,4).included,2)
  assert.deepEqual(split(entries,7,3,5),{A:9,C:3,R:1,B:5,included:5,extra:2})
  assert.equal(split(entries.slice(1),1,3,5),null)
  assert.equal(split([...entries,entries[0]],1,3,5),null)
  assert.throws(()=>split(entries,0,1,1))
})
test('reservation, replay, authorization, conflict and atomic audit',()=>{
  const db=new DatabaseSync(':memory:')
  initialize(db)
  db.exec("INSERT INTO access VALUES('t','p','a','owner'); INSERT INTO book VALUES('t','p','b',0,1)")
  for(const e of entries)db.prepare("INSERT INTO entry VALUES('t','p','b',?,?,?,?,?)").run(e.kind,e.units,e.at,e.recorded,e.evidence)
  const run=(patch={},commit=true)=>evaluate(db,'a',{tenant:'t',project:'p',term:'b',q:7,revision:0,token:'k',...patch},6,commit)
  const preview=run({},false)
  assert.equal(db.prepare('SELECT total_changes() AS n').get().n,8)
  assert.throws(()=>run({tenant:'x'}),/denied/)
  assert.throws(()=>run({project:'x'}),/denied/)
  assert.deepEqual(run(),preview)
  assert.deepEqual(run(),preview)
  assert.throws(()=>run({q:1}),/key conflict/)
  assert.throws(()=>run({token:'new'}),/review revision/)
  const next={revision:1,token:'new'}
  assert.equal(run(next,false).B,0)
  db.exec("UPDATE book SET complete=0")
  assert.equal(run(next,false),null)
  assert.throws(()=>run(next),/unknown/)
  db.exec("UPDATE book SET complete=1; CREATE TRIGGER stop BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT,'failure'); END")
  assert.throws(()=>run(next),/failure/)
  assert.equal(run(next,false).B,0)
  db.exec('DELETE FROM access')
  assert.throws(()=>run(),/denied/)
  assert.equal(db.prepare('SELECT count(*) n FROM audit').get().n,1)
  db.close()
})
test('conflicts retain both revisions for review without reserving more units',()=>{
  const db=new DatabaseSync(':memory:')
  initialize(db)
  db.exec(`INSERT INTO access VALUES('t','p','a','owner');
    INSERT INTO book VALUES('t','p','b',0,1);
    INSERT INTO entry VALUES('t','p','b','grant',8,1,1,'source')`)
  const request={tenant:'t',project:'p',term:'b',q:2,revision:0,token:'original'}
  const run=(updates={},commit=true)=>evaluate(db,'a',{...request,...updates},6,commit)
  assert.equal(run().included,2)
  assert.throws(()=>run({token:'late'},false),/review revision/)
  assert.throws(()=>run({project:'other'}),/denied/)
  assert.throws(()=>run({unexpected:true}),/invalid input/)
  const conflicts=()=>db.prepare('SELECT * FROM conflict ORDER BY rowid').all()
  assert.equal(conflicts().length,0)
  for(let i=0;i<2;i++){
    assert.throws(()=>run({q:4}),/key conflict/)
    assert.throws(()=>run({token:'late'}),/review revision/)
  }
  assert.deepEqual(conflicts().map(c=>[c.actor,c.token,c.reason,c.expected,c.observed,c.quantity]),[
    ['a','original','key conflict',0,1,4],['a','late','review revision',0,1,2]
  ])
  assert.equal(run({revision:1,token:'fresh'},false).B,6)
  assert.equal(run().included,2)
  assert.equal(db.prepare('SELECT count(*) n FROM audit').get().n,1)
  db.close()
})
