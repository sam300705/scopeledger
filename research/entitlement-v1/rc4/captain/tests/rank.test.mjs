import test from 'node:test';
import assert from 'node:assert/strict';
import {concepts,applies,dates,paraphrase} from '../concepts.mjs';
import {retrieve,explain} from '../rank.mjs';
import {corpus} from '../../../rc3/assurance/audit.mjs';
import {cases} from '../../challenge.mjs';
import {checks,passages} from '../../stress.mjs';
import base from '../../candidate.json' with {type:'json'};
import current from '../release/visible.json' with {type:'json'};
test('role markers, negation and Unicode phrases',()=>{
 assert.equal(paraphrase('  Ｌook over  '),'inspect');
 const r=concepts('Files must not be delivered to Bo by Ana.');
 assert.ok(r.passive&&r.negative);
 assert.equal(r.actor,'ana');assert.equal(r.recipient,'bo');
 assert.deepEqual(r.actions,['deliver']);
});
test('calendar validity and independent recorded time',()=>{
 assert.equal(dates('effective on 2026-02-29').start,null);
 assert.deepEqual(dates('effective february 2024 recorded march 1'),{start:'2024-02-01',end:'2024-02-29',seen:'2024-03-01'});
 assert.equal(dates('effective on 2025-08-21').start,'2025-08-21');
});
test('strict threshold boundaries',()=>{
 const q=concepts('exactly 50 kg').quantity;
 for(const [s,v] of [['at 50 kg or more',true],['below 50 kg',false],['at most 50 kg',true],['exactly 50 lb',false]])
   assert.equal(applies(q,concepts(s).quantity),v);
});
test('frozen port validation and rationale',()=>{
 assert.throws(()=>retrieve({query:' ',k:0,passages}),TypeError);
 const r=explain({query:'Who must deliver prints to Bo?',passages,k:3});
 assert.ok(r[0].reasons.includes('recipient matches'));
});
for(const [query,expected] of checks)test(query,()=>assert.deepEqual(retrieve({query,passages,k:3}).map(r=>r.id).sort(),expected));
test('stable order and k prefix for all visible calls',()=>{
 for(const {query,passages} of [...corpus(),...cases()]){
  const r=retrieve({query,passages,k:3});
  assert.deepEqual(retrieve({query,passages:passages.toReversed(),k:3}),r);
  assert.deepEqual(retrieve({query,passages,k:1}),r.slice(0,1));
 }
});
test('predefined advancement checks',()=>{
 for(const name of ['rc3','challenge']){
   const a=base[name],b=current[name];
   assert.equal(b.total.invalidHits,0);
   assert.ok(b.total.negativeHits<=a.total.negativeHits);
   for(const [k,v] of Object.entries(a.families))assert.ok(b.families[k].recallAt3>=v.recallAt3);
   assert.ok(b.details.every((r,i)=>r.coverage>=a.details[i].coverage));
 }
 assert.ok(current.rc3.total.first>base.rc3.total.first);
});
