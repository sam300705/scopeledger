import test from 'node:test';
import assert from 'node:assert/strict';
import {encoder,cosine,shutdown} from '../retrieval/embeddings.mjs';
test('semantic neighbor, stable order and isolated scopes',()=>{
 const x=encoder('a'),y=encoder('b');
 const texts=['Repair broken frames','Fix damaged picture frames','Clean the kitchen'];
 const [a,b,c]=x.encode(texts);
 assert.equal(a.length,384);assert.ok(cosine(a,b)>cosine(a,c)+.3);
 assert.ok(Math.abs(cosine(a,a)-1)<.00001);
 assert.equal(y.count(),0);
 assert.deepEqual(y.encode(texts.toReversed()).reverse(),[a,b,c]);
 a.fill(0);assert.ok(x.encode(texts)[0].some(Boolean));
 x.clear();assert.equal(x.count(),0);assert.equal(y.count(),3);
 shutdown();
});
