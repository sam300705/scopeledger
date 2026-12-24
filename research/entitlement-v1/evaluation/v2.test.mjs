import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,scenario,march} from './fixture.mjs';
import {resolveV2} from '../v2/resolve.mjs';
import {hash} from '../integration/intake.mjs';

export function example(kind){
  const packet=kind==='priority'?scenario('conflict'):fixture();
  const {scope}=packet;
  const text='Synthetic term '+kind;
  const source={scope,id:'term',revision:'r1',effectiveAt:scope.start,recordedAt:scope.start,text,sha256:hash(text)};
  packet.sources.push(source);
  const clause={scope,id:'clause',effectiveAt:scope.start,recordedAt:scope.start,verified:true,kind,
    proof:[{sourceId:'term',revision:'r1',startByte:0,endByte:text.length,quote:text}]};
  const m=packet.mandates.find(m=>m.id==='m-release');
  if(kind==='cap') Object.assign(clause,{actor:'R',action:'release',maximum:3});
  if(kind==='approval') Object.assign(clause,{actor:'R',action:'release',threshold:2,signer:'S'});
  if(kind==='priority') Object.assign(clause,{displaced:'ban',controlling:m.id});
  if(kind==='continuity'){
    m.scope={...scope,revision:'r0'};
    Object.assign(clause,{mandate:m.id,priorRevision:'r0'});
  }
  if(kind==='survival'){
    Object.assign(m,{actor:'S',mayDelegate:true});
    packet.mandates.push({...m,id:'child',actor:'R',issuer:'S',parent:m.id,effectiveAt:march(1)});
    packet.withdrawals.push({scope,id:'stop',mandate:m.id,effectiveAt:march(2),recordedAt:march(2),
      verified:true,notice:'none',receivedAt:null,proof:[packet.review.precedence]});
    Object.assign(clause,{child:'child',withdrawal:'stop'});
  }
  return {version:2,packet,clauses:[clause]};
}
const run=x=>resolveV2({allowed:true,scope:fixture().scope},()=>x);
for(const kind of ['cap','priority','continuity','survival']){
  test(kind+' verified',()=>{
    const x=example(kind);
    const copy=structuredClone(x);
    const result=run(x);
    assert.equal(result.outcome,'review');
    assert.ok(result.findings.find(f=>f.event==='a').supporting.some(r=>r.sourceId==='term'));
    assert.deepEqual(copy,x);
    x.clauses[0].verified=false;
    assert.equal(run(x).amounts,null);
  });
}
for(const kind of ['priority','continuity','survival']) test(kind+' missing',()=>{
  const x=example(kind); x.clauses=[];
  assert.equal(run(x).outcome,'clarify');
});
test('cap debit and retry',()=>{
  const x=example('cap');
  x.packet.events.push(structuredClone(x.packet.events[2]));
  assert.equal(run(x).outcome,'review');
  x.clauses[0].maximum=2;
  const r=run(x);
  assert.equal(r.findings.find(f=>f.event==='b').reason,'AGGREGATE_LIMIT');
  assert.equal(r.amounts,null);
});
test('conditional signature',()=>{
  const x=example('approval');
  assert.equal(run(x).outcome,'clarify');
  x.packet.events[2].coSigners=['S'];
  assert.equal(run(x).outcome,'review');
});
test('later terms leave no hint',()=>{
  const x=example('approval');
  x.clauses[0].recordedAt=march(21);
  x.packet.sources.at(-1).recordedAt=march(21);
  const r=run(x);
  x.clauses=[]; x.packet.sources.pop();
  assert.deepEqual(run(x),r);
});
test('revocation at issue defeats survival',()=>{
  const x=example('survival');
  x.packet.withdrawals[0].effectiveAt=march(1);
  assert.equal(run(x).amounts,null);
});
test('ambiguous replacement',()=>{
  const x=example('priority');
  x.clauses.push({...x.clauses[0],id:'other'});
  assert.equal(run(x).reason,'PRIORITY_CONFLICT');
});
test('proof substitution and scope mismatch',()=>{
  const x=example('cap');
  x.clauses[0].proof[0].quote='canary';
  assert.equal(run(x).reason,'BAD_SPAN');
  x.clauses[0].scope={...x.packet.scope,project:'other'};
  assert.deepEqual(run(x),{outcome:'unavailable'});
});
test('an insufficient priority winner cannot clear another path',()=>{
  const x=example('priority');
  const winner=x.packet.mandates.find(m=>m.id==='m-release');
  x.packet.mandates.push({...winner,id:'independent'});
  winner.maxPerAct=1;
  assert.equal(run(x).reason,'PRIORITY_CONFLICT');
});
test('delegated rights cannot grow at any depth',()=>{
  const x=example('survival');
  const child=x.packet.mandates.at(-1);
  child.actor='intermediate';
  child.mayDelegate=true;
  child.maxPerAct=3;
  const leaf={...child,id:'leaf',actor:'R',issuer:'intermediate',parent:child.id,maxPerAct:2};
  x.packet.mandates.push(leaf);
  assert.equal(run(x).outcome,'review');
  leaf.maxPerAct=4;
  assert.equal(run(x).amounts,null);
});
test('bridge cannot broaden scope or change prior revision',()=>{
  const x=example('continuity');
  x.clauses[0].priorRevision='other';
  assert.equal(run(x).reason,'REVISION_GAP');
  x.packet.mandates.find(m=>m.action==='release').scope.service='other';
  assert.deepEqual(run(x),{outcome:'unavailable'});
});
