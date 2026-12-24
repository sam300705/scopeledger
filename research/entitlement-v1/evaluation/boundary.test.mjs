import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from '../integration/resolve.mjs';
import {evaluate} from '../integration/api.mjs';
import {resolveV2} from '../v2/resolve.mjs';
import {fixture,scenario} from './fixture.mjs';

const a={allowed:true,scope:fixture().scope};
const opaque={outcome:'unavailable'};
test('scope-order across version, shape, API and V2 dispatch',()=>{
  for(const scope of [null,{}, {...a.scope,tenant:'other'}]){
    for(const version of [1,2,999]){
      const p={...fixture(),scope,version};
      for(const port of [resolve,evaluate,resolveV2]){
        assert.deepEqual(port(a,()=>p),opaque);
        assert.deepEqual(port(a,()=>({version,packet:p,clauses:[],unexpected:true})),opaque);
      }
    }
  }
});
test('foreign records override competing diagnostics',()=>{
  for(const key of ['sources','events','mandates']){
    const p=fixture();
    p[key][0].scope={...p.scope,tenant:'other'};
    p.review.complete=false;
    assert.deepEqual(resolve(a,()=>p),opaque);
  }
});
test('inapplicable contractual mandate blocks all findings and amounts',()=>{
  const p=fixture();
  p.mandates[0].scope={...p.scope,project:'SECRET'};
  const r=resolve(a,()=>p);
  assert.equal(r.outcome,'clarify');
  assert.equal(r.amounts,null);
  assert.deepEqual(r.findings,[]);
  assert.ok(!JSON.stringify(r).includes('SECRET'));
});
test('grouped release question names both visible acts',()=>{
  const r=resolve(a,()=>scenario('absent'));
  assert.match(r.question,/release.*a \(2026-03-03\).*b \(2026-03-04\).*r1/);
});

import {InputError} from '../integration/intake.mjs';
import {compare} from '../integration/api.mjs';
test('loader failures cannot inject public codes',()=>{
  for(const port of [resolve,resolveV2,evaluate])
    assert.deepEqual(port(a,()=>{throw new InputError('SECRET');}),opaque);
});
test('comparison requires matching demand and policy versions',()=>{
  assert.deepEqual(compare(a,fixture,()=>({...fixture(),demand:1})),opaque);
  assert.deepEqual(compare(a,fixture,()=>({version:2,packet:fixture(),clauses:[]})),opaque);
});
