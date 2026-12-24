import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project } from '../balance/index.mjs';
import { fixture } from './fixture.mjs';

test('500 seeded histories with partial holds and direct corrections',()=>{
  let seed = 713;
  function draw(n) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed % n + 1;
  }
  const template = fixture().events[0];
  for (let trial=0; trial<500; trial++) {
    const rows = [];
    function add(action,units,target=null) {
      const key = 'e'+rows.length;
      rows.push({...template,action,units,target,id:key,key,sequence:rows.length});
      return key;
    }
    const grant = draw(5000)+200;
    add('grant',grant);
    add('grant',10);
    add('amend',-10);
    const h = add('reserve',100);
    const a = draw(30), b = draw(30), c = draw(30);
    add('release',a,h);
    add('convert',b,h);
    add('release',c,h);
    const d = add('consume',100);
    const x = draw(40), y = draw(40);
    add('reverse',x,d);
    add('reverse',y,d);
    const result = project([...rows].reverse());
    assert.ok(result.ok);
    assert.deepEqual(result,project(rows));
    for (const s of result.steps) {
      assert.equal(s.granted, s.held+s.consumed+s.available);
      assert.ok(Math.min(s.held,s.consumed,s.available) >= 0);
    }
    assert.equal(result.steps.at(-1).available,grant-200+a+c+x+y);
    add('release',101-a-b-c,h);
    assert.deepEqual(project(rows),{ok:false,reason:'TARGET_INVALID'});
  }
});

test('overflow is blocked even when the final amount would fit',()=>{
  const first = fixture().events[0];
  assert.deepEqual(project([{...first,units:Number.MAX_SAFE_INTEGER},
    {...first,id:'second',sequence:1},{...first,action:'amend',id:'third',units:-1,sequence:2}]),
    {ok:false,reason:'BALANCE_CONFLICT'});
});

test('zero grant or amendment rejected even at the isolated projection port',()=>{
  const g=fixture().events[0];
  for(const rows of [[{...g,units:0}],[g,{...g,id:'zero',action:'amend',units:0,sequence:1}]])
    assert.deepEqual(project(rows),{ok:false,reason:'INVALID_UNITS'});
});

test('P1 TIE-1 ordering ambiguity precedes attempted debit',()=>{
  const [grant,reserve]=fixture().events;
  Object.assign(reserve,{effectiveAt:grant.effectiveAt,sequence:grant.sequence,units:1});
  grant.units=1;
  for(const rows of [[grant,reserve],[reserve,grant]])
    assert.deepEqual(project(rows),{ok:false,reason:'ORDER_UNKNOWN'});
});
