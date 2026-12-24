import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {runV2,score} from '../assurance/index.mjs';
import {setup,mandate} from '../assurance/fixtures.mjs';
import {catalog} from '../assurance/catalog.mjs';
import {resolveV2} from '../authority/v2.mjs';

// Follow-up probe outside the frozen corpus. An alternate grant must never
// launder an invalid root through a priority declaration.
const x=setup('priority');
mandate(x.p,'grant',{id:'alternate'});
assert.equal(resolveV2(x.a,()=>x.env).outcome,'review');
x.m.issuer='notROOT';
const invalid=resolveV2(x.a,()=>x.env);
assert.equal(invalid.outcome,'clarify');
assert.equal(invalid.amounts,null);

const original=catalog.find(c=>c.id==='survival-valid-three-level');
const corrected=score(resolveV2,{...original,id:original.id+'-erratum1',build(){
  const y=original.build();
  const dup=y.p.sources.filter(s=>s.id==='term0');
  assert.deepEqual(dup.map(s=>s.text),['Public survival § term0','Public cap § term0']);
  y.p.sources=y.p.sources.filter(s=>s!==dup[0]);
  return y;
}});
assert.deepEqual(corrected.flags,[]);
const data=runV2(resolveV2);
const summary={seed:data.seed,sha256:createHash('sha256').update(JSON.stringify(data)).digest('hex')};
for(const category of ['normative','exploratory']){
  const rows=data.results.filter(r=>r.category===category);
  const exceptions=rows.filter(r=>r.flags.length);
  assert.deepEqual(exceptions.map(r=>r.id), category==='normative'?[original.id]:
    ['continuity-current','time-survival-T-boundary--1','time-survival-T-boundary-0']);
  for(const row of exceptions){
    assert.deepEqual(row.flags,['uncertainty']);
    assert.equal(row.observed,'clarify');
  }
  summary[category]={total:rows.length,passed:rows.length-exceptions.length,exceptions};
}
assert.equal(Object.keys(data.properties).length,16);
for(const prop of Object.values(data.properties)){
  assert.equal(prop.passed,1250);
  assert.deepEqual(prop.invalid,[]);
  assert.deepEqual(prop.failed,[]);
}
console.log(JSON.stringify({...summary,pairs:20000,invalidRoot:invalid.outcome,corrected},null,2));
