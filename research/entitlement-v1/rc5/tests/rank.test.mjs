import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieve,engine} from '../retrieval/index.mjs';
import {checks,passages} from '../../rc4/stress.mjs';
import {intent,scoped} from '../retrieval/identity.mjs';
for(const [query,ids] of checks)test(query,()=>{
 const input={query,passages,k:3},before=structuredClone(input);
 const result=retrieve(input);
 assert.deepEqual(input,before);
 assert.deepEqual(result.map(r=>r.id).sort(),ids);
 assert.deepEqual(result,retrieve({...input,passages:passages.toReversed()}));
});
test('ambiguous declared aliases',()=>{
 const q=intent('Can Blue Group repair books?');
 assert.deepEqual(scoped(q,[{text:'Zenith also known as Blue Group.'},{text:'Prism aka Blue Group.'}]).issues,['ambiguous alias']);
});
test('scoped cache and malformed passage limits',()=>{
 const e=engine('tenant-A');
 assert.equal(e.count(),0);
 assert.throws(()=>e.retrieve({query:'x',passages:[...passages,passages[0]],k:2}),TypeError);
 assert.equal(e.count(),0);
});
