import test from 'node:test';
import assert from 'node:assert/strict';
import {config as p,event,at,pair,carry} from './samples.mjs';
import {checkpoint,incremental,resume,reconstruct,explain,allocate} from './index.mjs';
const rows=[...pair(),event(3,'reserve',2,{at:at(3)}),
  event(4,'amend',-1,{target:'e1',at:at(2),known:at(6),revision:'r2'}),
  event(5,'release',1,{target:'e3',at:at(4),known:at(7)})];
function query(t,k,events=rows){
  const T=at(t),K=at(k);
  return {T,K,review:{T,K,ledger:p.ledger,revision:p.revision,complete:true,permitted:true,
    recorded:K,sources:events.map(({source,revision})=>({source,revision}))}};
}
test('two independent axes and immutable answers',()=>{
  const early=reconstruct(p,rows,query(5,5));
  assert.equal(early.totals.A,6);
  assert.equal(reconstruct(p,rows,query(5,6)).totals.A,5);
  assert.equal(reconstruct(p,rows,query(5,7)).totals.H,1);
  assert.equal(reconstruct(p,rows,query(2,7)).totals.H,0);
  assert.equal(reconstruct(p,rows,query(10,7)).totals.X,5);
  assert.deepEqual(early,reconstruct(p,rows,query(5,5)));
});
test('future conflicts and amounts absent, no partial disclosure',()=>{
  const q=query(5,5);
  for(const extra of [{known:at(6)},{at:at(6)}]){
    const hidden={...rows[0],source:'private',n:98765,...extra};
    assert.deepEqual(explain(p,[hidden,...rows],q),explain(p,rows,q));
  }
  for(const bad of [null,{complete:false},{permitted:false},{recorded:at(6)},{sources:[]},{T:at(3)},{revision:'r2'}]){
    assert.deepEqual(explain(p,rows,q,{...q,review:bad&&{...q.review,...bad}}),{status:'blocked'});
  }
  assert.equal(reconstruct(p,rows,query(6,6,rows.slice(0,3))).reason,'REVIEW');
});
test('amendment before and after, dependency and period edges',()=>{
  const [a,b]=explain(p,rows,query(5,5),query(5,7)).views;
  assert.equal(a.timeline.length,3);
  const change=b.timeline.find(e=>e.kind==='amend');
  assert.deepEqual([change.before.G,change.G],[8,7]);
  assert.ok(b.edges.some(([from,to])=>from==='e3'&&to==='e5'));
  assert.deepEqual(explain({...p,expiry:'capped'},[carry()],query(5,5)).views[0].edges,[['e1','~e1','carry']]);
});
test('resume, reuse, interrupted rebuild and provenance',()=>{
  const prefix=rows.slice(0,2), items=rows.slice(0,3);
  const {token}=checkpoint(p,prefix,at(1));
  assert.throws(()=>checkpoint(p,prefix,at(1),()=>{throw Error('abort')}));
  incremental(p,token,items.slice(2),at(3)).steps[0].n=0;
  for(const T of [at(3),at(10),at(40)]){
    for(const result of [resume(p,token,items,T),incremental(p,token,items.slice(2),T)])
      assert.deepEqual(result,allocate(p,items,T));
  }
  for(const [policy,handle,input,T] of [[p,{...token},items],[p,token,items.slice(1)],
    [p,token,[{...prefix[0],revision:'r2'},...items.slice(1)]],[{...p,order:'fefo'},token,items],
    [p,token,items,at(0)],[p,token,[...prefix,event(7,'grant',1)]]])
    assert.equal(resume(policy,handle,input,T??at(3)).reason,'STALE');
  const later=checkpoint(p,items,at(4)).token;
  assert.equal(resume(p,later,rows,at(5)).reason,'STALE');
  assert.equal(allocate(p,rows,at(5)).totals.H,1);
});
test('checkpoint contains live lots, private indexes and carry children',()=>{
  const config={...p,expiry:'capped',undo:true};
  const prefix=[carry(),event(2,'reserve',4),event(3,'convert',2,{target:'e2'})];
  const suffix=[event(4,'undoConversion',1,{at:at(6),target:'e3'}),
    event(5,'release',3,{at:at(6),target:'e2'}),event(6,'consume',3,{at:at(7)})];
  const {token}=checkpoint(config,prefix,at(5));
  const r=incremental(config,token,suffix,at(8));
  assert.deepEqual(r.totals,{G:4,A:0,H:0,C:4,X:4});
  r.steps[1].lots[0].n=0;
  r.positions[0].parts[0].n=999;
  prefix[0].n=99;
  assert.equal(resume(config,token,prefix,at(8)).reason,'STALE');
  prefix[0].n=8;
  assert.deepEqual(incremental(config,token,suffix,at(8)),allocate(config,prefix.concat(suffix),at(8)));
});
