import test from 'node:test';
import assert from 'node:assert/strict';
import {regression,march} from '../research/reasoning/march';
import {attest,calculate,type Book,type Fact} from '../research/reasoning/ledger';
const fresh=():Book=>regression(5,5);
const run=(b:Book)=>calculate(b,attest(b,'fictional test'));
function extra(b:Book,patch:Partial<Fact>){
  const f={...b.facts.find(x=>x.kind==='hold')!,id:'another',...patch};
  b.facts.push(f);return f;
}
test('assisted March expectations, no mutation, reordered input and withheld changes',()=>{
  for(const [day,k,c,e] of [[5,5,0,4],[5,10,2,2],[5,11,2,2],[11,11,3,1]]){
    const b=regression(day,k),copy=structuredClone(b),r=run(b);
    assert.deepEqual([r.covered,r.excess],[c,e]);assert.deepEqual(b,copy);
    b.sources.reverse();b.facts.reverse();assert.deepEqual(run(b),r);
  }
  const b=fresh(),r=run(b);b.sources[1].text='hidden';b.facts[1].n=90;
  assert.deepEqual(run(b),r);
});
test('scope, stale, missing, conflict, prospective, period and revision boundaries',()=>{
  const b=fresh(),review=attest(b,'fictional');
  assert.equal(calculate(b).covered,null);
  assert.equal(calculate(b,{...review,complete:false}).status,'missing');
  assert.equal(calculate(b,{...review,conflicts:['equal rank']}).status,'conflict');
  b.query.T=march(8);assert.equal(calculate(b,review).covered,null);
  assert.equal(run(b).covered,0);
  b.query.T=b.term.end;assert.equal(calculate(b).status,'invalid');
  b.query.T=b.term.start;assert.equal(run(b).covered,4);
  b.sources[0].scope={...b.term.scope,language:'fr'};assert.equal(calculate(b).status,'invalid');
  const x=fresh();
  x.sources.push({...x.sources[0],version:2,recorded:march(6)});
  x.facts.push({...x.facts[0],version:2,n:8});
  assert.equal(run(x).covered,0);x.query.K=march(6);assert.equal(run(x).covered,3);
});
test('identity, correction type, double release, signature and unsupported negatives',()=>{
  for(const patch of [{kind:'accept',identities:['B1']},{kind:'release',target:'another'},
    {kind:'reverse',target:'Hold 5'},{kind:'release',target:'Hold 5',n:2},
    {kind:'amend',signed:false},{kind:'amend',n:-1},{kind:'release',target:'gone'}] as Partial<Fact>[]){
    const b=fresh();extra(b,{identities:undefined,...patch});assert.equal(run(b).covered,null);
  }
  const b=fresh();extra(b,{kind:'release',identities:undefined,target:'Hold 5'});
  b.facts.push({...b.facts.at(-1)!,id:'again'});assert.equal(run(b).covered,null);
});
test('signed reductions, conversions, deliveries, reversals and safe totals',()=>{
  const b=fresh();extra(b,{kind:'convert',target:'Hold 5',identities:['signed5']});
  extra(b,{id:'waiting',kind:'delivery',identities:undefined});
  assert.deepEqual(run(b).arithmetic,{allowance:5,used:5,held:0,net:0});
  extra(b,{id:'reverse',kind:'reverse',target:'another',identities:undefined});
  assert.equal(run(b).covered,1);
  b.term.reductions=true;extra(b,{id:'reduction',kind:'amend',n:-3,identities:undefined});
  assert.equal(run(b).deficit,2);
  b.facts[0].n=Number.MAX_SAFE_INTEGER;
  extra(b,{id:'bonus',kind:'amend',n:10,identities:undefined});assert.equal(run(b).covered,null);
});
test('seed 4104 whole-unit bounds and accounting invariants',()=>{
  let seed=4104;
  for(let i=0;i<250;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const b=fresh();b.facts[0].n=seed%17+1;b.query.demand=seed%9+1;
    const r=run(b);
    assert.equal(r.covered!+r.excess!,b.query.demand);
    assert.equal(r.available!-r.deficit!,b.facts[0].n-5);
    assert.ok(r.covered!<=r.available!&&r.covered!>=0&&r.excess!>=0);
  }
});
test('pickup delivery and page identities are scoped separately from revision rounds',()=>{
  for(const unit of ['page','pickup'] as const){
    const b=fresh();
    b.term.scope.unit=unit;b.term.scope.language='de';b.term.rule='Count signed '+unit+' identities';
    const used=b.facts.find(f=>f.kind==='accept')!;
    used.kind='delivery';used.identities=undefined;
    assert.equal(run(b).covered,4);
    used.kind='accept';used.identities=['a','b','c','d'];assert.equal(run(b).covered,0);
    used.signed=false;assert.equal(run(b).status,'invalid');
    b.sources[2].scope={...b.term.scope,unit:'revision-round'};
    assert.equal(calculate(b).status,'invalid');
  }
});
