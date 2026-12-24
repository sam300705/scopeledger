import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {generate,minimize,SEED} from './generate.mjs';
import {project} from './index.mjs';
import {admit} from './admission.mjs';
import {reconstruct} from "./history.mjs";
import {scope, day} from './fixtures.mjs';

// Independent quadratic oracle for the generator's one-effective-instant domain.
// Scan the full prefix for principal totals and cumulative outflows by target.
function oracle(rows) {
  const sorted=rows.toSorted((a,b)=>a.sequence-b.sequence);
  const steps=[], prefix=[];
  if(sorted[0]?.action!=='grant') return null;
  for(const e of sorted){
    if(prefix.at(-1)?.sequence===e.sequence) return null;
    if(e.target) {
      const p=prefix.find(x=>x.id===e.target);
      if(p?.action!==(e.action==='reverse'?'consume':'reserve')) return null;
      const taken=prefix.filter(x=>x.target===e.target).reduce((s,x)=>s+BigInt(x.units),0n);
      if(taken+BigInt(e.units)>BigInt(p.units)) return null;
    }
    prefix.push(e);
    const sum={grant:0n,amend:0n,consume:0n,reserve:0n,release:0n,convert:0n,reverse:0n};
    for(const x of prefix) sum[x.action]+=BigInt(x.units);
    const g=sum.grant+sum.amend;
    const h=sum.reserve-sum.release-sum.convert;
    const c=sum.consume-sum.reverse+sum.convert;
    const a=g-h-c;
    if([g,h,c,a].some(x=>x<0n || x>=2n**53n)) return null;
    steps.push({event:e.id,granted:Number(g),held:Number(h),consumed:Number(c),available:Number(a)});
  }
  return steps;
}

function mismatch(rows) {
  const actual=project(rows);
  return !isDeepStrictEqual(actual.ok?actual.steps:null,oracle(rows));
}

test('10000 deterministic histories against full prefix totals',()=>{
  let accepted=0, prefixes=0, longest=0;
  const patterns=new Set();
  for(let i=0;i<10000;i++){
    const rows=generate(i);
    patterns.add(rows.toSorted((x,y)=>x.sequence-y.sequence).map(x=>x.action).join('/'));
    longest=Math.max(longest,rows.length);
    if(mismatch(rows)) assert.fail(JSON.stringify({seed:SEED+i,rows:minimize(rows,mismatch)}));
    const r=project(rows);
    assert.deepEqual(project(rows.toReversed()),r);
    if(r.ok){
      const dedup=admit(scope,[...rows,structuredClone(rows[0])]);
      assert.ok(dedup.ok);
      assert.deepEqual(project(dedup.events),r);
      accepted++;
      prefixes+=r.steps.length;
      for(const s of r.steps) {
        assert.equal(s.granted,s.available+s.held+s.consumed);
        for(const n of [s.available,s.held,s.consumed,s.granted])
          assert.ok(Number.isSafeInteger(n) && n>=0);
      }
    } else assert.deepEqual(Object.keys(r),['ok','reason']);
  }
  assert.equal(accepted,6000);
  assert.ok(patterns.size>500 && longest>=100);
  console.log({seed:SEED,accepted,rejected:10000-accepted,prefixes,longest,patterns:patterns.size});
});

test('seeded earlier knowledge matches omission and independent visible oracle',()=>{
  const T=day(5), K=day(5);
  const query={scope,T,K,demand:6,review:{scope,T,K,complete:true,permitted:true,recordedAt:K}};
  let resolved=0;
  for(let i=0;i<10000;i++){
    const rows=generate(i);
    const clean=rows.filter(e=>e.recordedAt<=K);
    const snapshot=reconstruct(rows,query);
    assert.deepEqual(snapshot,reconstruct(clean,query),String(SEED+i));
    const expected=oracle(clean);
    assert.deepEqual(snapshot.ok?snapshot.steps:null,expected,String(SEED+i));
    if(snapshot.ok){
      const a=expected.at(-1).available;
      assert.deepEqual(snapshot.amounts,{available:a,covered:Math.min(a,6),excessForReview:6-Math.min(a,6)});
      resolved++;
    } else assert.deepEqual(snapshot,{ok:false,reason:'UNRESOLVED'});
  }
  assert.ok(resolved>0 && resolved<10000);
  console.log({earlyResolved:resolved,earlyBlocked:10000-resolved});
});
