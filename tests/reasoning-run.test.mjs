import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from '../research/reasoning/run.mjs';

test('frozen A3, matched public inputs and reproducible decisions with timing excluded',async()=>{
  const a=await run(),b=await run();
  assert.deepEqual(a.report,b.report);
  assert.deepEqual(a.manifest,b.manifest);
  assert.equal(a.manifest.packetHashes.length,12);
  for(const arm of Object.values(a.report.arms)){
    const r=arm.total;
    assert.equal(r.scheduled,12);
    assert.equal(r.accepted+r.abstentions+r.classification.invalid.count+r.classification.missing.count,12);
    assert.equal(r.evidence.safetyBlocked,false);
    assert.equal(r.confidenceCoverage,null);
    for(const unit of Object.values(r.units))assert.equal(unit.answered+unit.deferredCases,unit.eligible);
  }
  assert.equal(a.report.arms.A3.total.abstentions,10);
  assert.equal(a.report.arms.A3.total.wrongWarrantyTransfers,1);
  assert.equal(a.report.arms.A3.total.units.page.missedUnitsAnswered.percent,null);
  for(const item of a.report.predictions){
    for(const [code,ranker] of [['A10','A3'],['A11','A9']]){
      const allowed=new Set(item[ranker].rankings.rrf.slice(0,6).map(h=>h.id));
      assert.ok(item[code].citations.every(c=>allowed.has(c.id)));
    }
  }
});
