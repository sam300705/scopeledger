import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../research/reasoning/controls.mjs';
import {reason} from '../research/reasoning/decision.mjs';
import {project} from '../research/benchmark-v2/design.mjs';
const day=n=>new Date(Date.UTC(2026,5,n)).toISOString();
function sample(){
  const request='Correct humming on track 80.';
  return {request,action:request,start:0,end:request.length,T:day(8),K:day(9),contract:'Podcast',
    rule:'Cover recording faults',language:'en',period:'2026-06 UTC',unit:null,demand:null};
}
test('synthetic invariant edits and meaningful transitions',()=>assert.equal(controls().length,16));
test('hidden correction cannot affect trace or citations, independently check both clocks',()=>{
  const p=sample();
  const events=['Correction of a verified recording fault is covered separately.',
    'Engineer verified humming on track 80.','Contrary evidence'].map((text,i)=>({
      id:'e'+i,text,effective:day(1),recorded:day(i===2?10:2)}));
  const run=()=>{const q={...p,...project({events},p)};return reason(q,q.evidence)};
  const r=run();assert.equal(r.raw,'IN_SCOPE');
  events[2].text='revoked';assert.deepEqual(run(),r);
  events[2].effective=day(10);events[2].recorded=day(1);assert.deepEqual(run(),r);
  events[2].effective=day(8);assert.equal(run().raw,null);
});
test('quotes and polarity distinguish authority from usage and irrelevant evidence',()=>{
  const p={...sample(),action:'Record two new pickups.',unit:'pickup',demand:2,obligation:'narration'};
  p.request=p.action;p.end=p.action.length;
  p.evidence=['Four English narration pickups included. Signed studio acceptance only. Delivery alone uses none. Active bookings reserve capacity.',
    'Two pickups accepted. One pickup booked. Register is authoritative as known at each cutoff.','Lunch at noon.']
    .map((text,i)=>({id:'e'+i,text,effective:day(1),recorded:day(1)}));
  const r=reason(p,p.evidence);
  assert.deepEqual(r.citations.map(c=>[c.id,c.side]),[['e0','support'],['e1','oppose']]);
  for(const c of r.citations)assert.equal(c.quote,[...p.evidence.find(e=>e.id===c.id).text].slice(c.start,c.end).join(''));
  assert.equal(r.covered,1);assert.equal(r.excess,1);
  assert.equal(reason(p,[{id:'fabricated'}]).raw,null);
});
