import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieve} from '../retrieval/index.mjs';
const p={id:'a',revision:'r1',text:'👋 hold',startByte:2,endByte:11};
const q={query:'reserve',passages:[p],k:3};
test('unique hit, no mutation, order and abstention',()=>{
 const copy=structuredClone(q);
 assert.deepEqual(retrieve(q),[{id:'a',revision:'r1',startByte:2,endByte:11}]);
 assert.deepEqual(q,copy);
 const b={...p,id:'b'};
 assert.deepEqual(retrieve({...q,passages:[p,b]}),retrieve({...q,passages:[b,p]}));
 assert.deepEqual(retrieve({...q,query:'warranty'}),[]);
});
for(const [i,x] of [null,{...q,k:11},{...q,query:'👋'.repeat(129)},{...q,other:1},
 ...[[p,p],[{...p,startByte:-1}],[{...p,text:'bad'}],[{...p,id:'X!'}],[{...p,other:true}],Array(501).fill(p)].map(passages=>({...q,passages}))].entries())
 test('invalid query '+i,()=>assert.throws(()=>retrieve(x),TypeError));
