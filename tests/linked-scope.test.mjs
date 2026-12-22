import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,build,groups} from '../research/linked/fixtures.mjs';
import {priority,boundary} from '../research/linked/scope.mjs';
import {reason} from '../research/reasoning/decision.mjs';
import {challenges} from '../research/challenge/audit.mjs';

const base={raw:'OUT_OF_SCOPE',manual:true,citations:[]};
const scope=(p,ids=p.evidence.map(e=>e.id))=>priority(p,ids,base);
function interpret(...lines){
  const p=structuredClone(fresh[6].p);
  p.evidence=lines.map((s,i)=>({...p.evidence[0],id:'id'+i,text:'Signed by Desk: '+s+'.'}));
  return scope(p);
}
const old='V1 excludes invoice pages';
const full='V2 replaces V1 in full and includes invoice pages';

test('signed versions, explicit replacement, reinstatement, narrower amendment and irrelevant terms',()=>{
  const r=interpret(old,full);
  assert.equal(r.covered,2);
  assert.deepEqual(r.citations.map(c=>c.side),['oppose','support']);
  assert.equal(r.trace.find(t=>t.active).issuer,'Desk');
  assert.equal(interpret(old,full,'V3 reinstates V1 over V2').covered,0);
  assert.equal(interpret(old,'V3 amends V1 for invoices only and includes invoice pages').covered,2);
  assert.equal(interpret(old,'V3 amends V1 for catalog only').covered,0);
});
test('no implicit rights, orphan, cycles, competing replacements, mixed issuers and restricted candidates',()=>{
  for(const clauses of [[old,'V3 removes invoice exclusion from V1'],[full],
    ['V1 replaces V2 in full and includes invoice pages',full],
    [old,full,'V3 replaces V1 in full and excludes invoice pages'],
    [old,'V4 adds invoice coverage to V1'],[old,'V1 includes invoice pages']])
    assert(interpret(...clauses).reason);
  const p=structuredClone(fresh[7].p);
  assert(scope(p,[p.evidence[0].id]).reason);
  p.evidence[1].text=p.evidence[1].text.replace('Board','Stranger');
  assert(scope(p).reason);
  assert(scope({...p,language:'de'}).reason);
});
test('both clocks filter revisions without leaking a hidden change',()=>{
  for(const i of [3,4]){
    const x=structuredClone(groups[i]);
    const [a,b]=build(x,i);
    assert.equal(scope(a.p).covered,0);
    assert.equal(scope(b.p).covered,2);
    x[3][1][2]='Tampered later version';
    assert.deepEqual(scope(a.p),scope(build(x,i)[0].p));
  }
});
test('unsigned side note cannot replace signed terms, conflicting translations demand review',()=>{
  assert.equal(scope(fresh[12].p).covered,2);
  const conflict=scope(fresh[13].p);
  assert.equal(conflict.raw,'AMBIGUOUS');
  assert.equal(conflict.covered,null);
  assert(conflict.question);
  assert.equal(interpret('V1 includes invoice pages','V2 adds invoice coverage to V1').covered,2);
});
test('active sibling survives, actual cancellation, conditions, unresolved referents and relative time refuse',()=>{
  const p=fresh[10].p;
  assert.equal(boundary(p,base),base);
  assert.equal(boundary(challenges[2].p,base),base);
  assert(boundary(fresh[11].p,base).reason);
  assert(boundary(fresh[15].p,base).reason);
  for(const prefix of ['Only if signed. ','Cancel the invoice request. ','Send it. ','🚫 Do not ']){
    const request=prefix+p.action;
    assert(boundary({...p,request,start:[...prefix].length,end:[...request].length},base).reason);
  }
  assert(boundary({...p,start:1},base).reason);
  assert(boundary(challenges[9].p,base).reason);
  assert(boundary({...p,evidence:[{...p.evidence[0],text:'Conversion rate pending.'}]},base).reason);
});
test('wrong warranty asset cannot become affirmative and foreign period never controls',()=>{
  const p=challenges[7].p;
  assert.notEqual(boundary(p,scopeForRepair(p)).raw,'IN_SCOPE');
  function scopeForRepair(q){return priority(q,q.evidence.map(e=>e.id),reason(q,q.evidence))}
  assert(scope({...fresh[6].p,period:'2027-01 UTC'}).reason);
});
