import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guard} from '../research/pipeline/experiments.mjs';
import {digest,neutral} from '../research/pipeline/local.mjs';
import {packet} from '../research/annotation/schema.mjs';
const report=JSON.parse(readFileSync('docs/research-v2/GOAL-8-SIMULATED.json'));
test('guard requires retrieved coverage and matching verification',()=>{
  const p=neutral(packet('p5','B'));
  const result={raw:'IN_SCOPE',rankings:{rrf:p.evidence}};
  assert.equal(guard(p,result).citations.length,2);
  const other=neutral(packet('p6','B'));
  assert(guard(other,{raw:'IN_SCOPE',rankings:{rrf:other.evidence}}).reason);
  assert(guard({...p,action:'Do not correct clipping on track 12.'},result).reason);
  assert(guard(p,{raw:'IN_SCOPE',rankings:{rrf:p.evidence.filter(e=>!e.id.endsWith('-repair'))}}).reason);
  assert(guard({...p,evidence:[...p.evidence,{id:'extra',text:'Fault disputed.'}]},result).reason);
});
test('paired artifacts preserve frozen protocol, references, controls and undefined rates',()=>{
  const bytes=readFileSync('docs/research-v2/GOAL-7-SIMULATED.json');
  assert.equal(digest(bytes),report.frozen);
  assert.equal(digest(readFileSync('research/pipeline/PROTOCOL.md')),report.protocol);
  assert.equal(JSON.parse(bytes).referenceHash,report.expanded.referenceHash);
  assert.equal(report.diagnostics.length,12);
  assert.equal(report.controls[0].guarded,report.controls[1].guarded);
  assert.notEqual(report.controls[2].guarded,'IN_SCOPE');
  for(const family of Object.values(report.families)){
    for(const arm of Object.values(family)){
      assert.equal(arm.interval,null);
      for(const unit of Object.values(arm.units)){
        assert.equal(unit.missed,null);
        assert.equal(unit.wrongful,null);
      }
    }
  }
  assert.equal(report.families.museum.baseline.quality.rrf.recall,12/16);
  assert.equal(report.families.localization.expanded.quality.rrf.recall,15/15);
});
