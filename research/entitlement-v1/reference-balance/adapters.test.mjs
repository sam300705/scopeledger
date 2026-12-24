import test from 'node:test';
import assert from 'node:assert/strict';
import {scope,act,events,day} from './fixtures.mjs';
import {publicActs} from './vectors.mjs';
import {admit} from './admission.mjs';
import {project} from './index.mjs';
import {reconstruct} from './history.mjs';
import {stream} from './stream.mjs';

function query(T,K,demand=4) {
  return {T,K,demand,scope,review:{scope,T,K,complete:true,permitted:true,recordedAt:K}};
}
const march = events([['grant',5],['amend',2],['consume',4],['reserve',1],['release',1,4]])
  .map((e,i)=>({...e,effectiveAt:day([1,1,3,4,11][i]),recordedAt:day([1,10,3,4,11][i])}));
const blocked = {ok:false,reason:'UNRESOLVED'};

test('four March horizons and equal visible results after future omission',()=>{
  const early = reconstruct(march,query(day(5),day(5)));
  const frozen = JSON.stringify(early);
  for (const [t,k,n] of [[5,5,0],[5,10,2],[5,11,2],[11,11,3]]) {
    const q = query(day(t+1,-1),day(k+1,-1));
    const r = reconstruct(march.toReversed(),q);
    assert.deepEqual(r.amounts,{available:n,covered:n,excessForReview:4-n});
    const clean = march.filter((_,i)=>!(i===1 && k<10 || i===4 && t<11));
    assert.deepEqual(r,reconstruct(clean,q));
  }
  assert.equal(JSON.stringify(early),frozen);
  assert.throws(()=>early.amounts.covered=1);
});
test('historical target appears at inclusive recording boundary',()=>{
  const [g,d,r] = events([['grant',2],['consume',2],['reverse',1,2]]);
  d.recordedAt=day(6);
  r.effectiveAt=day(4);
  r.recordedAt=day(5);
  const list=[g,d,r];
  assert.deepEqual(reconstruct(list,query(day(5),day(6,-1))),blocked);
  assert.equal(reconstruct(list,query(day(5),day(6))).amounts.available,1);
  r.recordedAt=day(7);
  assert.equal(reconstruct(list,query(day(5),day(7,-1))).amounts.available,0);
  assert.equal(reconstruct(list,query(day(4),day(7))).amounts.available,1);
});
test('no future ID collisions, amounts, references or counts',()=>{
  const q=query(day(5),day(5));
  const later={...march[0],units:99,actor:'hidden',recordedAt:day(5,1)};
  const future={...later,recordedAt:day(1),effectiveAt:day(5,1)};
  assert.deepEqual(reconstruct([...march,later,future],q),reconstruct(march,q));
  assert.equal(reconstruct(march,query(day(5),day(10,-1))).amounts.available,0);
  assert.equal(reconstruct(march,query(day(5),day(10))).amounts.available,2);
});
test('missing or mismatched snapshot never becomes zero',()=>{
  const q=query(day(5),day(5));
  for(const review of [{complete:false},{permitted:false},{T:day(4)},{K:day(6)},
    {scope:{...scope,revision:'later'}},{recordedAt:day(6)}])
    assert.deepEqual(reconstruct(march,{...q,review:{...q.review,...review}}),blocked);
  for(const bad of [query(day(32),day(5)),query(day(5),'bad'),{...q,demand:0}])
    assert.deepEqual(reconstruct(march,bad),blocked);
  assert.deepEqual(reconstruct([],q),blocked);
  assert.deepEqual(reconstruct([{...march[0],recordedAt:'bad'}],q),blocked);
});
test('canonical retries collapse before ties and arithmetic',()=>{
  const rows=events(publicActs);
  const baseline=project(rows);
  for(const e of rows){
    const retry=Object.fromEntries(Object.entries(e).reverse());
    retry.scope=Object.fromEntries(Object.entries(scope).reverse());
    const admitted=admit(scope,[retry,...rows.toReversed()]);
    assert.deepEqual(project(admitted.events),baseline);
  }
});
test('collisions in either direction, proof order and scope',()=>{
  const rows=events(publicActs);
  const e=rows[3];
  e.evidence.push(...rows[0].evidence);
  for(const patch of [{key:'other'},{id:'other'},{units:2},{target:'e1'},
    {actor:'other'},{evidence:e.evidence.toReversed()},{sequence:8},
    {scope:{...scope,tenant:'other'}},{scope:{...scope,project:'other'}}]){
    const other={...e,...patch};
    assert.equal(admit(scope,[...rows,other]).ok,false);
    assert.equal(admit(scope,[other,...rows]).ok,false);
  }
  const next={...scope,tenant:'other'};
  assert.ok(admit(next,[{...e,scope:next}]).ok);
});
test('stale reads would overdraft without version checks',()=>{
  const free=1;
  const unsafe=[1,1].filter(q=>q<=free).reduce((a,q)=>a-q,free);
  assert.equal(unsafe,-1);
  for(const [left,right] of [['reserve','reserve'],['consume','consume'],['reserve','consume'],
    ['release','convert'],['convert','convert'],['release','release'],['reverse','reverse']]){
    for(const flip of [true,false]){
      const s=stream(scope);
      s.append(0,act(1,'grant',1));
      const linked=['release','convert','reverse'].includes(left);
      if(linked) s.append(1,act(2,left==='reverse'?'consume':'reserve',1));
      const candidates=[act(3,left,1,linked?2:null),act(4,right,1,linked?2:null)];
      if(flip) candidates.reverse();
      const v=s.read().version;
      const first=s.append(v,candidates[0]);
      assert.ok(first.ok);
      const committed=s.read();
      assert.equal(s.append(v,candidates[1]).reason,'STALE');
      assert.equal(s.append(v+1,candidates[1]).ok,false);
      assert.deepEqual(s.append(v,candidates[0]),first);
      assert.deepEqual(s.read(),committed);
      const {granted,held,consumed,available}=committed.replay.steps.at(-1);
      assert.equal(granted,held+consumed+available);
    }
  }
});
test('rollback and receipt recovery after acknowledgement loss',()=>{
  const s=stream(scope), g=act(1,'grant',2);
  const before=s.read();
  assert.equal(s.append(0,g,true).reason,'ABORT');
  assert.deepEqual(s.read(),before);
  const receipt=s.append(0,g);
  assert.ok(receipt.ok);
  const h=act(2,'reserve',2);
  assert.ok(s.append(1,h).ok);
  assert.equal(s.append(0,g),receipt);
  g.units=3;
  assert.equal(s.append(0,g).ok,false);
  assert.equal(s.read().version,2);
  assert.equal(s.read().replay.steps.at(-1).available,0);
  assert.equal(s.append(2,act(3,'release',1,2),true).reason,'ABORT');
  assert.equal(s.read().version,2);
});
test('stale but affordable writer needs a fresh version, exact retry wins once',()=>{
  const s=stream(scope);
  s.append(0,act(1,'grant',5));
  const h=act(2,'reserve',1), d=act(3,'consume',1);
  const left=s.append(1,h);
  assert.deepEqual(s.append(1,structuredClone(h)),left);
  assert.equal(s.append(1,d).reason,'STALE');
  assert.equal(s.read().version,2);
  assert.equal(s.append(2,d).ok,true);
  assert.equal(s.read().replay.steps.at(-1).available,3);
});
