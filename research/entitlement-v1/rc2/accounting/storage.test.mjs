import test from 'node:test';
import assert from 'node:assert/strict';
import {sandbox} from './storage.mjs';
import {config,event,at,pair} from './samples.mjs';
const grant=pair(), first=[event(3,'reserve',6)], second=[event(4,'reserve',6)];
test('WAL read, busy contender, stale version, overspend and duplicate',()=>sandbox(config,connect=>{
  const a=connect(), b=connect();
  a.append('start',0,grant);
  a.append('one',2,first,stage=>{
    if(stage!=='during') return;
    assert.equal(b.read(at(1)).projection.totals.A,8);
    assert.throws(()=>b.append('two',2,second),/locked/);
    assert.throws(()=>b.append('two',0,second),/locked/);
  });
  assert.throws(()=>b.append('two',2,second),/STALE/);
  assert.throws(()=>b.append('two',3,second),/CAPACITY/);
  assert.throws(()=>b.append('new',3,first),/UNIQUE/);
  assert.equal(b.read(at(1)).projection.totals.A,2);
}));
for(const point of ['before','during','commit','ack']){
  test('abort at '+point+' then reopen and retry',()=>sandbox(config,connect=>{
    const a=connect();
    assert.throws(()=>a.append('batch',0,grant,s=>{if(s===point) throw Error('injected')}),/injected/);
    a.db.close();
    const b=connect();
    assert.equal(b.read(at(1)).v,point==='ack'?2:0);
    assert.equal(b.append('batch',0,grant),2);
    assert.equal(b.append('one',2,first),3);
    assert.equal(b.append('batch',0,grant),2);
    assert.throws(()=>b.append('batch',0,first),/CONFLICT/);
    assert.throws(()=>b.append('batch',3,grant),/CONFLICT/);
    assert.deepEqual(b.read(at(1)).projection.totals,{G:8,A:2,H:6,C:0,X:0});
  }));
}
for(const sql of ['DELETE FROM events WHERE pos=1','UPDATE events SET pos=4 WHERE pos=1',
  "UPDATE events SET data='{}' WHERE pos=2"]){
  test('reject damaged fixture '+sql,()=>sandbox(config,connect=>{
    const a=connect();
    a.append('batch',0,grant);
    a.db.exec(sql);
    assert.throws(()=>a.read(at(1)),/CORRUPT/);
    assert.throws(()=>a.append('batch',0,grant),/CORRUPT/);
  }));
}
