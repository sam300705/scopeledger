import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveV2} from './v2.mjs';
import {resolveJoint} from '../orchestration/joint.mjs';
import {build,catalog} from '../benchmarks/public.mjs';
import {march} from '../../evaluation/fixture.mjs';
const access={scope:build('baseline').packet.scope,allowed:true};
const run=x=>(x.version===3?resolveJoint:resolveV2)(access,()=>x);
const holds=['late','conflict','over','approval','revoked','notice','gap','quorum','tie'];
for(const [name] of catalog) test(name,()=>{
  const x=build(name), before=structuredClone(x);
  const r=run(x);
  assert.equal(r.outcome,name==='barred'?'refuse':holds.includes(name)?'clarify':'review');
  assert.deepEqual(x,before);
  if(r.outcome==='review') assert.equal(r.amounts.available,name==='exhausted'?0:name==='partial'?2:4);
  else {assert.equal(r.amounts,null);assert.ok(!r.steps);}
  const p=(x.base??x).packet;
  p.events.reverse();p.mandates.reverse();
  assert.deepEqual(run(x),r);
});
for(const [label,change] of Object.entries({
  'missing signer':x=>x.principals.pop(),
  'expired':x=>x.principals[1].untilExclusive=march(3),
  'duplicate':x=>x.principals.push(x.principals[0]),
  'wrong party':x=>x.principals[1].party='studio',
  'unverified':x=>x.quorums[0].verified=false,
  'invalid proof':x=>x.quorums[0].proof[0].startByte=1,
  'unsafe threshold':x=>x.quorums[0].threshold=Infinity,
  'wrong signer':x=>x.base.packet.events[2].coSigners=['R','S'],
  'same principal twice':x=>x.base.packet.events[2].coSigners=['S','S']
})) test(label,()=>{const x=build('party');change(x);assert.equal(run(x).outcome,'clarify');});
test('priority must have a verified root even with another valid route',()=>{
  const x=build('priority'), m=x.packet.mandates.find(m=>m.id==='m-release');
  x.packet.mandates.push({...m,id:'alternate'});m.issuer='other';
  assert.equal(run(x).reason,'PRIORITY_CONFLICT');
});
test('late quorum does not change visible digest',()=>{
  const x=build('quorum');
  x.quorums[0].recordedAt=march(21);
  const r=run(x); x.quorums=[];
  assert.deepEqual(run(x),r);
});
test('combined cap ignores retry',()=>{
  const x=build('cap');
  x.packet.events.push(structuredClone(x.packet.events[2]));
  assert.equal(run(x).outcome,'review');
});
for(const [label,scenario,change,expected] of [
  ['survival needs receipt','survival',x=>x.packet.withdrawals[0].notice='required','clarify'],
  ['priority cannot remove controlling denial','priority',x=>x.packet.mandates.at(-1).controlling=true,'refuse'],
  ['displaced term expired','priority',x=>x.packet.mandates.at(-1).untilExclusive=march(2),'clarify'],
  ['displaced term unverified','priority',x=>x.packet.mandates.at(-1).verified=false,'clarify'],
  ['foreign revision project','bridge',x=>x.packet.mandates.find(m=>m.scope.revision==='r0').scope.project='other','clarify'],
  ['foreign revision tenant','bridge',x=>x.packet.mandates.find(m=>m.scope.revision==='r0').scope.tenant='other','unavailable']
]) test(label,()=>{
  const x=build(scenario);
  change(x);
  const r=run(x);
  assert.equal(r.outcome,expected);
  assert.ok(!r.amounts && !r.steps);
  if(expected==='unavailable') assert.deepEqual(r,{outcome:'unavailable'});
});

for(const [label,change,reason,words] of [
  ['absent proof',x=>x.clauses[0].proof=[],'MISSING_PROOF',/attestation/],
  ['invalid span',x=>x.clauses[0].proof[0].revision='wrong','BAD_SPAN',/byte range/],
  ['self bridge',x=>{
    x.packet.mandates.find(m=>m.scope.revision==='r0').scope.revision='r1';
    x.clauses[0].priorRevision='r1';
  },'REVISION_GAP',/prior revision/],
  ['survival at withdrawal',x=>x.clauses[0].effectiveAt=march(2),'INVALID_SURVIVAL',/delegation/],
  ['survival after withdrawal',x=>x.clauses[0].effectiveAt=march(3),'INVALID_SURVIVAL',/delegation/]
]) test(label+' requests specific evidence without leaking records',()=>{
  const x=build(reason==='REVISION_GAP'?'bridge':'survival');
  change(x);
  const d=run(x);
  assert.equal(d.reason,reason);
  assert.match(d.question,words);
  assert.equal(d.visibleDigest,null);
  assert.deepEqual(d.findings,[]);
  assert.equal(d.amounts,null);
  assert.ok(!d.steps);
});
