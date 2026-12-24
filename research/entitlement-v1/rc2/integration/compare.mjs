// Synthetic single-owner, single-period cases only. Never select a commercial policy.
import assert from 'node:assert/strict';
import {allocate,project,checkpoint,resume} from '../accounting/index.mjs';
import {session} from '../api/index.mjs';
import {prepare} from '../authority/v2.mjs';
import {catalog,build} from '../benchmarks/public.mjs';

let blocked=0,replayed=0,steps=0;
for(const [key] of catalog){
  const x=build(key), base=x.base??x, {scope}=base.packet;
  const d=session(()=>({allowed:true,scope,epoch:1}),()=>x).request('evaluate');
  if(d.outcome!=='review'){
    assert.ok(!d.amounts && !d.steps);
    blocked++;
    continue;
  }
  const {p}=prepare(base,scope);
  assert.equal(scope.unit,'revision-round');
  assert.equal(scope.currency,null);
  assert.ok(p.T<scope.endExclusive);
  assert.deepEqual(project(p.events).steps,d.steps);
  const policy={version:'accounting-2',ledger:scope.contract,unit:'round',currency:null,
    order:'fifo',expiry:'expire',cross:'honor',undo:false,revision:scope.revision};
  const rows=d.steps.map(({event})=>{
    const e=p.events.find(e=>e.id===event);
    assert.equal(e.actor,'R');
    const fields=e.action==='grant'?{end:scope.endExclusive,carry:null}:
      {owner:e.actor,...(e.target?{target:e.target}:{grants:null})};
    return {id:e.id,key:e.key,ledger:policy.ledger,unit:policy.unit,currency:null,at:e.effectiveAt,
      known:e.recordedAt,seq:e.sequence,kind:e.action,n:e.units,source:e.evidence[0].sourceId,
      revision:scope.revision,...fields};
  });
  const result=allocate(policy,rows,p.T);
  assert.equal(result.ok,true,key+' '+result.reason);
  assert.deepEqual(result.steps.map(({id,G,H,C,A})=>({event:id,granted:G,held:H,consumed:C,available:A})),d.steps);
  assert.equal(result.totals.A,d.amounts.available);
  const prefix=rows.slice(0,3);
  const snap=checkpoint(policy,prefix,prefix.at(-1).at);
  assert.ok(snap.ok);
  assert.deepEqual(resume(policy,snap.token,rows,p.T),result);
  replayed++;
  steps+=rows.length;
}
assert.equal(replayed+blocked,24);
console.log({replayed,blocked,steps});
