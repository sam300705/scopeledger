import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compare,validateCost} from '../research/evaluation/statistics.mjs';
import {packet,cases} from '../research/annotation/schema.mjs';
import {simulated} from '../research/annotation/simulation.mjs';

const arm=slot=>cases.map(c=>({...c,packet:packet(c.id,slot),ref:simulated(c.id,'J'),
  pred:simulated(c.id,slot),status:'valid',deficit:null}));
const config={replicates:20};
const cost={kind:'SIMULATED',preparationMs:6000,reviewMs:36000,evidenceMs:6000,adjudicationMs:6000,
  correctionMs:6000,onboardingMs:60000,directPaise:100,modelPaise:0};

test('SIMULATED paired families, fixed-seed intervals and leave-one-out sensitivity',()=>{
  const a=arm('A'),b=arm('B');
  const result=compare(a,b);
  assert.equal(result.seed,4104);
  assert.equal(result.replicates,10000);
  assert.deepEqual(result,compare(a.reverse(),b));
  assert.equal(result.overall.difference.accuracy,-25);
  assert.equal(result.overall.difference.medianMs,3000);
  // Each unit appears in only one family. Draws without it are undefined.
  assert.deepEqual(result.intervals['pickup.wrongfulUnitsEligible'],
    {contributingFamilies:1,lower:null,upper:null,undefinedReplicates:2490});
  assert.deepEqual(result.intervals['page.wrongfulUnitsEligible'],
    {contributingFamilies:1,lower:null,upper:null,undefinedReplicates:2446});
  assert.equal(result.intervals.accuracy.contributingFamilies,2);
  assert.equal(result.overall.difference['pickup.wrongfulUnitsEligible'],-12.5);
  assert.equal(result.overall.difference['page.wrongfulUnitsEligible'],50);
  assert.equal(result.byFamily[0].family,'localization');
  assert.equal(result.byFamily[0].A0['pickup.numericCoverage'],null);
  assert.equal(result.leaveOneOut[0].difference['pickup.missedUnitsAnswered'],50);
  assert.equal(result.screen,'REVISE_WORKFLOW');
  assert.equal(result.decision,'INSUFFICIENT_EVIDENCE');
  assert.match(result.warning,/Too few/);
});

test('SIMULATED first seeded bootstrap draw includes a linked two-row family twice',()=>{
  // Sorted groups a,b,c. Seed 4104 draws b,a,a. A1 invents three extras per a.
  const rows=[['a',3],['a',1],['b',1],['c',1]].map(([family,covered],i)=>({
    id:String(i),family,status:'valid',packet:{unit:'page'},
    ref:{label:'IN_SCOPE',covered,excess:0},pred:{label:'IN_SCOPE',covered,excess:0,elapsedMs:10}
  }));
  const changed=structuredClone(rows);
  changed[0].pred={label:'OUT_OF_SCOPE',covered:0,excess:3,elapsedMs:20};
  const result=compare(rows,changed,{replicates:1});
  const key='page.wrongfulUnitsAnswered';
  assert.equal(result.overall.difference[key],50); // 3 / 6
  assert.equal(result.byFamily[0].difference[key],75); // 3 / 4
  assert.equal(result.intervals[key].lower,600/9); // 6 / (1 + 4 + 4)
  assert.equal(result.intervals.accuracy.upper,-40); // 2 wrong out of 5
  assert.equal(result.intervals['page.missedUnitsAnswered'].undefinedReplicates,1);
});

test('SIMULATED no invented costs or intervals, identical arms and invalid comparisons',()=>{
  const empty=compare([],[],config);
  assert.equal(empty.intervals.accuracy.undefinedReplicates,20);
  assert.equal(empty.overall.difference.accuracy,null);
  const rows=arm('A').slice(0,6);
  const single=compare(rows,rows,config);
  assert.equal(single.operations.A0.perDecisionPaise,null);
  assert.equal(single.operations.A0.totalWorkflowMs,null);
  assert.equal(single.intervals.accuracy.lower,null);
  assert.equal(single.leaveOneOut[0].difference.accuracy,null);
  assert.equal(single.overall.difference.accuracy,0);
  assert.equal(compare(rows,rows,{...config,safetyBlocked:true}).decision,'SAFETY_BLOCKED');
  assert.throws(()=>compare(rows,[...rows,rows[0]],config));
  assert.throws(()=>compare(rows,rows,{seed:-1}));
  assert.throws(()=>compare(rows,rows,{thresholds:{minFamilies:1}}));
  assert.throws(()=>compare(rows,rows,{replicates:0}));
});

test('SIMULATED separate setup and modeled cost, prefer equivalent cheaper spreadsheet only in screen',()=>{
  const a=arm('A').map(r=>({...r,cost})),b=structuredClone(a);
  for(const r of b)r.cost.directPaise=200;
  const result=compare(a,b,{...config,hourlyINR:[300]});
  assert.equal(result.operations.A0.totalWorkflowMs,720000);
  assert.equal(result.operations.A0.onboardingMs,720000);
  assert.equal(result.operations.A0.perDecisionPaise,100);
  assert.equal(result.operations.A0.hypothetical[0].perDecisionINR,11);
  assert.equal(result.screen,'PREFER_SPREADSHEET');
  assert.equal(result.decision,'INSUFFICIENT_EVIDENCE');
  b[0].cost.modelPaise=null;
  assert.equal(compare(a,b,config).operations.A1.hypothetical[0].perDecisionINR,null);
  assert.equal(compare(a,b,config).screen,'INSUFFICIENT_EVIDENCE');
  b[0].cost.kind='MEASURED';
  assert.throws(()=>compare(a,b,config));
  for(const patch of [{reviewMs:-1},{directPaise:2.1},{extra:'private'},{kind:'unknown'}])
    assert.throws(()=>validateCost({...cost,...patch}));
});
