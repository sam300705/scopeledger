import assert from 'node:assert/strict';
import test from 'node:test';
import {timeline,compare} from './visualization.mjs';
import {events,scope,day} from './fixtures.mjs';
import {publicActs} from './vectors.mjs';

const query=K=>({T:day(5),K,demand:6,scope,
  review:{scope,T:day(5),K,complete:true,permitted:true,recordedAt:day(1)}});
test('reconciled steps retain targets, residuals and demand split',()=>{
  const rows=events(publicActs);
  const result=timeline(rows.toReversed(),query(day(5)));
  assert.deepEqual(result.amounts,{available:4,covered:4,excessForReview:2});
  assert.deepEqual(result.points.map(p=>p.remaining),[null,5,3,2,0,3,2]);
  assert.deepEqual(result.points.map(p=>p.target),[null,null,'e2','e2','e2',null,'e6']);
  assert.deepEqual(result.points.map(p=>p.available),[8,3,5,6,6,3,4]);
  rows[0].units=99;
  assert.equal(result.points[0].units,8);
  assert.throws(()=>result.points[0].units=99);
});
test('later K reveals correction only in its own snapshot',()=>{
  const rows=events(publicActs);
  rows.at(-1).recordedAt=day(10);
  const a=query(day(5)),b=query(day(10));
  const pair=compare(rows,a,b);
  assert.equal(pair.availableChange,1);
  assert.deepEqual(pair.before,timeline(rows.slice(0,-1),a));
  const hidden={...rows[0],recordedAt:day(12),units:100};
  assert.deepEqual(compare([...rows,hidden],a,b),pair);
});
test('entire visualization suppressed on either blocked snapshot',()=>{
  const rows=events(publicActs), a=query(day(5)),b=query(day(10));
  b.review.complete=false;
  for(const x of [timeline(rows,b),compare(rows,a,b),compare(rows,b,a),
    compare(rows,a,{...a,demand:5}),timeline(rows.slice(1),a)])
    assert.deepEqual(x,{status:'blocked'});
});
