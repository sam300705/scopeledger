import test from 'node:test';
import assert from 'node:assert/strict';
import {measure,gate} from './score.mjs';

test('universal abstention fails even with zero false acceptances',()=>{
  const r=measure(()=>({status:'insufficient',selected:[],reasons:['EMPTY']}));
  const direct=r.groups['direct:total'];
  assert.equal(direct.falseAccept,0);
  assert.equal(direct.falseReject,direct.positive);
  assert.throws(()=>gate(r),/development errors/);
});
