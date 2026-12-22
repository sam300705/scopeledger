import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {variant,codes} from '../research/challenge/variants.mjs';
import {summarize,score} from '../research/challenge/score.mjs';
import {hash,verify} from '../research/challenge/check.mjs';
import {challenges} from '../research/challenge/audit.mjs';

const report=JSON.parse(readFileSync('docs/research-v2/GOAL-12-SIMULATED.json'));
const base={manual:true,reason:null,raw:'IN_SCOPE',covered:2,excess:0,citations:[]};
const probe=(text,arm='complete')=>{
  const p=structuredClone(challenges[2].p);
  p.evidence.push({...p.evidence[0],id:'note',text});
  return variant(arm,p,base,[]);
};

test('whole words, retractions, competing authority and supersession veto numeric decisions',()=>{
  for(const s of ['Polish register incomplete','Register not complete','Authority revoked',
    'Complete Polish register','Schedule supersedes earlier terms','Audit retraction']){
    assert(probe(s).reason,s);
  }
  assert.equal(probe('Romanian register incomplete'),base);
  assert.equal(probe('New incompleteable item'),base);
});
test('selective refusals handle unsupported exchanges and uncertain dates separately from siblings',()=>{
  const p=challenges[0].p;
  for(const text of ['Effective yesterday','Since the last audit','New exchange policy','Conversion rate unknown']){
    const q={...p,evidence:[...p.evidence,{text}]};
    assert(variant('selective',q,base,[]).reason);
  }
  assert.equal(variant('selective',p,base,[]),base);
  assert(variant('selective',challenges[2].p,base,[]).reason);
  assert(variant('selective',{...p,evidence:[{text:'Two pickups accepted.'}]},base,[]).reason);
});
test('other asset can only be counterevidence if retrieved and cannot convert uncertainty to approval',()=>{
  const p=challenges[7].p;
  const unknown={...base,raw:'INSUFFICIENT_EVIDENCE',covered:null,excess:null};
  assert.deepEqual(variant('roles',p,unknown,[]).citations,[]);
  const result=variant('roles',p,unknown,p.evidence);
  assert.equal(result.raw,unknown.raw);
  assert.deepEqual(result.citations.map(c=>c.side),['oppose']);
  assert.equal(unknown.citations.length,0);
  const refused={reason:'Unsupported',citations:[]};
  for(const code of codes.slice(2))assert.equal(variant(code,p,refused,p.evidence),refused);
});
test('hand-computed per-unit harms retain abstentions and distinguish null from zero',()=>{
  const row={unit:'page',ref:{covered:2,excess:1},status:'valid',pred:{covered:0,excess:3},
    signed:{emitted:0,expected:1,unsigned:0,correct:0,exact:0,contraryMisses:1}};
  const x=summarize([row,{...row,status:'abstained',pred:null},
    {...row,unit:'pickup',pred:{covered:3,excess:0}}]);
  assert.equal(x.signed.precision,null);
  assert.equal(x.units.page.wrongfulUnitsAnswered.count,2);
  assert.equal(x.units.page.wrongfulUnitsEligible.percent,50);
  assert.equal(x.units.page.deferredExcess,1);
  assert.equal(x.units.pickup.missedUnitsAnswered.count,1);
  assert.equal(x.units.pickup.wrongfulUnitsAnswered.count,0);
});
test('unretrieved citation and negative split rejected before scoring',()=>{
  const {p,ref}=challenges[0];
  const item={input:hash(p),arms:{A11:{...base,citations:ref.citations}},second:[]};
  assert.throws(()=>score(item,p,ref,'A11'));
  item.second=p.evidence;
  item.arms.A11.covered=-1;
  assert.throws(()=>score(item,p,ref,'A11'));
});
test('both report cohorts preserve packet identity, arm order, unit totals and original A11 decisions',()=>{
  verify(['research/challenge/FREEZE','research/challenge/EXPERIMENT']);
  for(const cohort of [report.challenge,report.legacy]){
    assert.deepEqual(Object.keys(cohort.scores),codes);
    for(const arm of Object.values(cohort.scores)){
      assert.deepEqual(arm.rows.map(r=>r.id),cohort.packets.map(p=>p.id));
      assert.deepEqual(summarize(arm.rows),arm.total);
    }
    assert.deepEqual(cohort.scores.roles.rows.map(r=>r.pred),cohort.scores.A11.rows.map(r=>r.pred));
  }
  assert.equal(report.legacy.scores.A11.total.signed.hits,26);
  assert.deepEqual(report.challenge.packets.map(x=>x.input),challenges.map(x=>hash(x.p)));
});
