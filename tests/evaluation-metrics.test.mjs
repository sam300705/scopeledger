import {test} from "node:test";
import assert from "node:assert/strict";
import {cases,packet,validate} from "../research/annotation/schema.mjs";
import {simulated} from "../research/annotation/simulation.mjs";
import {metrics} from "../research/evaluation/metrics.mjs";

function fixture(id,choice){
  const p=packet(id,"J");
  const ref=simulated(id,"J");
  const pred=structuredClone(ref);
  if(choice==="defer"){
    Object.assign(pred,{label:"INSUFFICIENT_EVIDENCE",covered:null,excess:null,
      completeness:"uncertain",question:"Can we verify the register?",confidence:"low"});
  }else if(typeof choice==="number"){
    Object.assign(pred,{covered:choice,excess:p.demand-choice,
      label:choice===0?"OUT_OF_SCOPE":choice===p.demand?"IN_SCOPE":"PARTIALLY_IN_SCOPE",
      confidence:"high",completeness:"complete",question:""});
  }
  return {id,packet:p,ref,pred:validate(p,pred),status:"valid",deficit:id==="l5"?1:null};
}

test("SIMULATED perfect labels, eligibility, no invented numeric warranty or prior quantity",()=>{
  const all=cases.map(({id})=>fixture(id));
  const {classification:c,units,confidence}=metrics(all);
  assert.equal(c.accuracy.percent,100);
  assert.equal(c.macroF1,100);
  assert.equal(c.balancedAccuracy,100);
  assert.equal(c.appropriateAbstention.count,3);
  assert.equal(c.decisionCoverage.percent,75);
  assert.deepEqual(Object.keys(units).sort(),["page","pickup"]);
  assert.equal(units.pickup.eligible,4);
  assert.equal(units.pickup.correctCovered,8);
  assert.equal(units.pickup.priorDeficit,null);
  assert.equal(units.page.priorDeficit,1);
  assert.equal(units.page.correctCovered,2);
  assert.equal(units.page.missedUnitsAnswered.total,6);
  assert.equal(units.page.exactEligible.percent,100);
  assert.equal(confidence.brier,null);
  assert.equal(confidence.calibrationError,null);
});

test("SIMULATED reference rows and prediction columns, zero-support policy, confidence and calibration",()=>{
  // Two in-scope, one partial reference. Predictions in, out, in.
  const rows=[fixture("p2"),fixture("p4",0),fixture("p1",2)];
  rows[0].probability=1;
  rows[1].probability=0.5;
  rows[2].pred.confidence="medium";
  const {classification:c,confidence:q}=metrics(rows);
  assert.deepEqual(c.matrix[0],[1,1,0,0,0]);
  assert.deepEqual(c.matrix[2],[1,0,0,0,0]);
  assert.equal(c.accuracy.count,1);
  assert.equal(c.perClass.IN_SCOPE.f1.percent,50);
  assert.equal(c.perClass.OUT_OF_SCOPE.f1.percent,0);
  assert.equal(c.exclusionAccuracy.percent,null);
  assert.equal(c.partialAccuracy.percent,0);
  assert.equal(c.perClass.AMBIGUOUS.f1.percent,null);
  assert.equal(c.macroF1,50/3);
  assert.equal(c.balancedAccuracy,25);
  assert.equal(q.highConfidenceError.percent,50);
  assert.equal(q.distribution.medium.percent,0);
  assert.equal(q.curve[0].coverage.count,2);
  assert.equal(q.curve[0].risk.percent,50);
  assert.equal(q.curve[1].risk.count,2);
  assert.equal(q.probabilities,2);
  assert.equal(q.brier,0.125);
  assert.equal(q.calibrationError,0.25);
  assert.throws(()=>metrics([{...rows[0],probability:2}]));
});

test("SIMULATED matched unit denominators, positive and negative errors, deferred covered and excess",()=>{
  // (1/1 -> 0/2), (2/0 -> 1/1), (2/1 -> 3/0), (3/0 deferred).
  const {pickup:u}=metrics([fixture("p1",0),fixture("p2",1),fixture("p3",3),fixture("p4","defer")]).units;
  assert.deepEqual(u.wrongfulUnitsAnswered,{count:2,total:5,percent:40});
  assert.deepEqual(u.wrongfulUnitsEligible,{count:2,total:8,percent:25});
  assert.equal(u.missedUnitsAnswered.percent,50);
  assert.equal(u.fullyCoveredMarkedExtra.percent,100);
  assert.equal(u.overCases.count,2);
  assert.equal(u.underCases.count,1);
  assert.equal(u.correctCovered,3);
  assert.equal(u.deferredCovered,3);
  assert.equal(u.deferredExcess,0);
  assert.equal(u.numericCoverage.percent,75);
  const unknown=metrics([fixture("l1",2),fixture("l2","defer")]);
  assert.equal(unknown.units.page.unsupportedSplits.percent,100);
  assert.equal(unknown.classification.unsupportedCertainty.percent,100);
  assert.equal(unknown.units.page.deferredExcess,1);
  assert.equal(unknown.units.page.wrongfulUnitsAnswered.percent,null);
});

test("SIMULATED always extra, always defer, missing and invalid remain visible even with zero denominators",()=>{
  const ids=["p1","p2","p3","p4"];
  const extra=metrics(ids.map(id=>fixture(id,0)));
  assert.equal(extra.units.pickup.wrongfulUnitsEligible.percent,100);
  assert.equal(extra.units.pickup.fullyCoveredMarkedExtra.count,2);
  const abstain=metrics(ids.map(id=>fixture(id,"defer")));
  assert.equal(abstain.units.pickup.exactAnswered.percent,null);
  assert.equal(abstain.units.pickup.exactEligible.percent,0);
  assert.equal(abstain.units.pickup.numericCoverage.percent,0);
  assert.equal(abstain.confidence.curve[2].risk.percent,null);
  const empty=metrics([]);
  assert.equal(empty.classification.accuracy.percent,null);
  assert.equal(empty.classification.macroF1,null);
  assert.equal(empty.classification.balancedAccuracy,null);
  assert.deepEqual(empty.units,{});
  const absent=metrics(["invalid","missing"].map((status,i)=>({...fixture(ids[i]),pred:null,status})));
  assert.equal(absent.classification.invalid.percent,50);
  assert.equal(absent.classification.missing.percent,50);
  assert.equal(absent.classification.accuracy.percent,null);
  assert.equal(absent.classification.accuracyScheduled.percent,0);
  assert.equal(absent.units.pickup.deferredCases,0);
});

test("SIMULATED explicit adapter abstention differs from unknown labels, invalid responses and missing data",()=>{
  const refuse=id=>({...fixture(id),status:"abstained",pred:null});
  const result=metrics([fixture("l4"),refuse("l1"),refuse("p1"),fixture("p2")]);
  const c=result.classification;
  assert.equal(c.modelAbstention.percent,50);
  assert.equal(c.accuracy.total,2);
  assert.equal(c.ambiguityRecognition.count,1);
  assert.equal(c.insufficientRecognition.percent,null);
  assert.equal(c.appropriateAbstention.count,2);
  assert.equal(c.decisionCoverage.percent,25);
  assert.equal(result.confidence.curve[2].coverage.percent,25);
  assert.equal(result.units.pickup.numericCoverage.percent,50);
  assert.equal(result.units.pickup.deferredExcess,1);
  assert.equal(result.units.pickup.deferredCovered,1);
  assert.equal(result.units.page.unsupportedSplits.percent,0);
  assert.equal(c.missing.count+c.invalid.count,0);
});
