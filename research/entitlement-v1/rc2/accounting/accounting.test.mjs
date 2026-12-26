import test from 'node:test';
import assert from 'node:assert/strict';
import {allocate,parseQuantity,convertTime,project} from './index.mjs';
import {config as p,at,event as e,pair,mixed,carry} from './samples.mjs';

function reject(rows,policy=p,T=at(6)){
  const r=allocate(policy,rows,T);
  assert.equal(r.ok,false);
  assert.deepEqual(Object.keys(r),['ok','reason']);
}
const run=(rows,policy=p,T=at(6))=>allocate(policy,rows,T);
test('FIFO FEFO and explicit identities',()=>{
  const rows=[...pair(),e(3,'reserve',6)];
  const input=structuredClone(rows);
  const first=run(rows);
  assert.deepEqual(first.steps.at(-1).lots,[{grant:'e1',n:3},{grant:'e2',n:3}]);
  assert.deepEqual(run(rows.toReversed()),first);
  assert.deepEqual(rows,input);
  const last=run(rows,{...p,order:'fefo'});
  assert.deepEqual(last.buckets.map(b=>b.A),[2,0]);
  const explicit={...p,order:'explicit'};
  reject(rows,explicit);
  rows[2].grants=['e2','e1'];
  assert.deepEqual(run(rows,explicit),last);
  for(const list of [['e1'],['e1','e1'],['bogus'],[]]){
    rows[2].grants=list;
    reject(rows,explicit);
  }
});
test('missing policy, invalid terms and dimensions',()=>{
  for(const patch of [{order:null},{expiry:'guess'},{cross:'guess'},{undo:1},{version:1}])
    reject(pair(),{...p,...patch});
  for(const patch of [{ledger:'b'},{end:at(1)},{unit:'day'},{currency:'USD'},{seq:-1},
    {n:NaN},{n:0},{n:-2},{n:1.1},{n:2**53},{extra:true}]) reject([{...pair()[0],...patch}]);
  assert.equal(project(pair()).ok,false);
});
test('partial releases and conversion span grants, fixed owner',()=>{
  const r=run(mixed());
  assert.deepEqual(r.totals,{G:8,A:4,H:0,C:4,X:0});
  assert.deepEqual(r.positions[0].parts.map(x=>x.n),[0,0]);
  assert.deepEqual(r.buckets.map(b=>b.C),[1,3]);
  for(const patch of [{owner:'B'},{target:'e5'},{target:'e99'},{n:3}])
    reject([...mixed().slice(0,6),e(7,'release',1,{target:'e3',...patch})]);
  reject([...mixed(),e(8,'convert',1,{target:'e3'})]);
});
test('explicit conversion undo restores original lots only',()=>{
  const rows=[...mixed(),e(8,'undoConversion',2,{target:'e5'})];
  reject(rows);
  const allow={...p,undo:true};
  const r=run(rows,allow);
  assert.deepEqual(r.positions[0].parts.map(x=>x.n),[1,1]);
  assert.deepEqual(r.totals,{G:8,A:4,H:2,C:2,X:0});
  reject([...rows,e(9,'undoConversion',2,{target:'e5'})],allow);
  reject([...rows,e(9,'reverse',1,{target:'e5'})],allow);
  assert.equal(run([...rows,e(9,'release',2,{target:'e3'})],allow).totals.A,6);
});
test('multiple direct reversals limited by principal despite spare consumption',()=>{
  const rows=[...pair(),e(3,'consume',6),e(4,'consume',1),
    e(5,'reverse',2,{target:'e3'}),e(6,'reverse',4,{target:'e3'})];
  assert.deepEqual(run(rows).buckets.map(b=>b.C),[0,1]);
  reject([...rows,e(7,'reverse',1,{target:'e3'})]);
});
test('capped transfer is single-use at exclusive boundary',()=>{
  const policy={...p,expiry:'capped'};
  const rows=[carry()];
  assert.equal(run(rows,policy,at(4)).totals.A,8);
  const r=run(rows,policy,at(5));
  assert.deepEqual(r.totals,{G:3,A:3,H:0,C:0,X:5});
  assert.equal(r.buckets[1].id,'~e1');
  assert.equal(run(rows,policy,at(10)).totals.X,8);
  assert.equal(run([...rows,e(2,'consume',2,{at:at(5)})],policy).totals.A,1);
  reject([...rows,e(2,'consume',4,{at:at(5)})],policy);
  reject(rows); reject(pair(),policy);
});
test('straddling holds, expired releases, late direct reversal',()=>{
  const rows=[e(1,'grant',8,{end:at(3)}),e(2,'reserve',4),e(3,'consume',2)];
  reject(rows,{...p,cross:'block'});
  const x=[...rows,e(4,'convert',2,{target:'e2',at:at(3)})];
  reject(x,{...p,cross:'releaseOnly'});
  const r=run([...x,e(5,'release',2,{target:'e2',at:at(4)}),
    e(6,'reverse',1,{target:'e3',at:at(4)})]);
  assert.deepEqual(r.totals,{G:3,A:0,H:0,C:3,X:5});
  reject([...rows,e(4,'consume',1,{at:at(3)})]);
  reject([...rows,e(4,'amend',1,{at:at(3),target:'e1'})]);
});
test('amendment limits and safe prefixes',()=>{
  const max=Number.MAX_SAFE_INTEGER;
  assert.equal(run([e(1,'grant',max)]).totals.A,max);
  reject([e(1,'grant',max),e(2,'grant',1)]);
  reject([...pair(),e(3,'amend',-4,{target:'e1'})]);
  assert.equal(run([...pair(),e(3,'amend',-3,{target:'e1'})]).totals.A,5);
});
test('exact retries, changed identity and ambiguous chronology',()=>{
  const rows=mixed();
  assert.deepEqual(run([...rows,...structuredClone(rows)]),run(rows));
  for(const patch of [{id:'x'},{key:'x'},{n:2}]) reject([...rows,{...rows[0],...patch}]);
  reject([rows[0],{...rows[1],seq:1}]);
  reject([rows[0],{...rows[1],key:rows[0].key}]);
});
test('decimal and dimension boundaries',()=>{
  assert.equal(parseQuantity('12.30',2),1230);
  assert.equal(parseQuantity('90071992547409.91',2),Number.MAX_SAFE_INTEGER);
  for(const bad of ['+1','01','0','1e3','1.001','90071992547409.92',1.1])
    assert.throws(()=>parseQuantity(bad,2));
  const rule={from:'minute',to:'hour',numerator:1,denominator:60};
  assert.equal(convertTime(120,'minute','hour',rule),2);
  assert.throws(()=>convertTime(61,'minute','hour',rule));
  assert.throws(()=>convertTime(1,'hour','day'));
  assert.throws(()=>convertTime(2,'minor','minor',rule));
  for(const unit of ['hour','minute','day','minor']){
    const currency=unit==='minor'?'USD':null;
    const policy={...p,unit,currency};
    const g=e(1,'grant',2,{unit,currency});
    assert.ok(run([g],policy).ok);
    reject([g,e(2,'consume',1,{unit,currency:'EUR'})],policy);
  }
});
