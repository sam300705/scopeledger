import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../integration/resolve.mjs';
import { hash } from '../integration/intake.mjs';
import { fixture, scenario, march } from './fixture.mjs';

const run = p => resolve({scope:fixture().scope,allowed:true},()=>p);
const release = p => p.mandates.find(m=>m.action==='release');
function withdraw(p, at=march(3)) {
  const w = {id:'w1',scope:p.scope,mandate:release(p).id,effectiveAt:at,recordedAt:march(10),
    notice:'none',receivedAt:null,verified:true,proof:[p.review.precedence]};
  p.withdrawals.push(w);
  return w;
}
function delegate(p) {
  const root = release(p);
  root.mayDelegate = true;
  root.actor = 'M';
  const child = {...root,id:'child',parent:root.id,issuer:'M',actor:'R',maxPerAct:2};
  p.mandates.push(child);
  return child;
}
test('B1 timeline and exact coverage',()=>{
  const r = run(fixture());
  assert.deepEqual(r.amounts,{available:4,covered:4,excessForReview:2});
  assert.deepEqual(r.steps.map(s=>[s.granted,s.held,s.consumed,s.available]),[
    [8,0,0,8],[8,5,0,3],[8,3,0,5],[8,2,0,6],[8,0,2,6],[8,0,5,3],[8,0,4,4]]);
  assert.equal(r.findings.length,7);
});
test('access before load',()=>{
  let calls = 0;
  assert.deepEqual(resolve({allowed:false},()=>calls++),{outcome:'unavailable'});
  assert.equal(calls,0);
});
test('late authority is indistinguishable from omitted authority',()=>{
  const p = scenario('late');
  const r = run(p);
  assert.deepEqual(r,run(scenario('absent')));
  assert.equal(r.reason,'AUTH_UNKNOWN');
  assert.equal(JSON.stringify(r).includes('m-release'),false);
  p.K = p.review.K = march(21);
  assert.equal(run(p).outcome,'review');
});
test('controlling bar retains adverse and favorable spans',()=>{
  const r = run(scenario('barred'));
  assert.equal(r.outcome,'refuse');
  const a = r.findings.find(f=>f.event==='a');
  assert.ok(a.supporting.length && a.opposing.length);
  assert.equal(r.amounts,null);
  assert.ok(!('steps' in r));
});
test('unresolved priority',()=>assert.equal(run(scenario('conflict')).outcome,'clarify'));
test('future events and unknown sources do not change snapshot',()=>{
  const p = fixture(), expected = run(p);
  p.events.push({...p.events[0],id:'secret',effectiveAt:march(21)});
  p.sources.push({...p.sources[0],id:'private',recordedAt:march(21)});
  assert.deepEqual(run(p),expected);
});
test('stable digest and no input writes on shuffle or retry',()=>{
  const p = fixture(), r = run(p);
  p.events.push(structuredClone(p.events[2]));
  p.events.reverse(); p.sources.reverse(); p.mandates.reverse();
  const copy = structuredClone(p);
  assert.deepEqual(run(p),r);
  assert.deepEqual(p,copy);
});
test('receipt known only after K is not used',()=>{
  const p = fixture(), w = withdraw(p);
  w.notice = 'required';
  const missing = run(p);
  w.receivedAt = march(22);
  assert.deepEqual(run(p),missing);
  assert.equal(w.receivedAt,march(22));
});
for (const [name,mutate] of Object.entries({
  'wrong tenant': p=>p.scope.tenant='another',
  'wrong project': p=>p.events[0].scope={...p.scope,project:'other'},
  'wrong unit': p=>p.mandates[0].scope={...p.scope,unit:'hours'},
  'wrong revision': p=>p.sources[0].scope={...p.scope,revision:'r2'}
})) test(name,()=>{const p=fixture(); mutate(p); assert.deepEqual(run(p),{outcome:'unavailable'});});
for (const [name,mutate] of Object.entries({
  'different version':p=>p.version=2, 'unsupported policy':p=>p.policy='new',
  'extra key':p=>p.answer=true, 'unknown field':p=>p.events[0].signed=true,
  'missing completeness':p=>p.review.complete=false, 'different K':p=>p.K=march(19),
  'wrong precision':p=>p.T='2026-03-20T12:00:00Z', 'empty':p=>p.events=[],
  'zero demand':p=>p.demand=0, 'unsafe demand':p=>p.demand=2**53,
  'invalid units':p=>p.events[0].units=1.5, 'negative grant':p=>p.events[0].units=-8,
  'unverified actor':p=>p.events[0].verified=false, 'unverified mandate':p=>release(p).verified=false,
  'wrong target':p=>release(p).target='d', 'over cap':p=>release(p).maxPerAct=1,
  'missing cosigner':p=>release(p).coSigners=['X'], 'invalid root':p=>release(p).issuer='any',
  'invalid start':p=>release(p).effectiveAt=march(4), 'end exclusive':p=>release(p).untilExclusive=march(4),
  'withdrawn at use':p=>withdraw(p), 'receipt missing':p=>withdraw(p).notice='required',
  'receipt at use':p=>Object.assign(withdraw(p),{notice:'required',receivedAt:march(4)}),
  'missing parent':p=>delegate(p).parent='missing',
  'broadened cap':p=>delegate(p).maxPerAct=9,
  'no power to delegate':p=>{delegate(p);release(p).mayDelegate=false;},
  'ancestor revoked':p=>{delegate(p);withdraw(p);},
  'cycle':p=>{const child=delegate(p);child.maxPerAct=8;Object.assign(release(p),{parent:child.id,issuer:'R'});},
  'wrong source hash':p=>p.sources[0].text+=' ',
  'invalid quote':p=>p.review.inventory.quote='changed',
  'bad revision':p=>p.review.rule.revision='r2',
  'missing proof':p=>p.events[1].evidence=[],
  'duplicate evidence':p=>p.events[1].evidence.push(p.events[1].evidence[0]),
  'partial UTF-8':p=>{p.sources[0].text='é';p.sources[0].sha256=hash('é');Object.assign(p.review.rule,{quote:'é',startByte:1,endByte:2});},
  'duplicate key':p=>p.events[0].key='a', 'duplicate id':p=>p.events[0].id='a',
  'over release':p=>p.events[3].units=4, 'over convert':p=>p.events[4].units=3,
  'over reverse':p=>p.events[6].units=4, 'wrong correction type':p=>p.events[6].target='h',
  'negative balance':p=>p.events[0].units=4,
  'ambiguous sequence':p=>Object.assign(p.events[1],{effectiveAt:march(1),sequence:0})
})) test(name,()=>{
  const p=fixture(); mutate(p); const r=run(p);
  assert.equal(r.outcome,'clarify'); assert.equal(r.amounts,null); assert.ok(!('steps' in r));
});
for (const [name,mutate] of Object.entries({
  'narrow delegation':delegate, 'inclusive cap':p=>release(p).maxPerAct=2,
  'inclusive start':p=>release(p).effectiveAt=march(3),
  'later withdrawal':p=>withdraw(p,march(5)),
  'later receipt':p=>Object.assign(withdraw(p),{notice:'required',receivedAt:march(5)}),
  'verified cosigners':p=>{release(p).coSigners=['X'];for(const e of p.events)e.coSigners=['X'];},
  'multibyte exact':p=>{const text='é हिन्दी 🧩';Object.assign(p.sources[0],{text,sha256:hash(text)});
    Object.assign(p.review.rule,{quote:text,endByte:Buffer.byteLength(text)});}
})) test(name,()=>{const p=fixture();mutate(p);assert.equal(run(p).outcome,'review');});
