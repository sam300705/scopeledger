import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,inspect} from './index.mjs';
import {p,q,hit} from './fixtures.mjs';
const a=p('Mia may edit maps.'), query=ps=>q('Can Mia edit maps?',ps);
const h=hit(a);
function invalid(input,hits) {
  assert.equal(validate(input,hits),false);
  const r=inspect(input,hits);
  assert.equal(r.status,'insufficient');
  assert.deepEqual(r.selected,[]);
  assert.ok(r.reasons.length);
}

test('shortlist, bounds, exact membership and irrelevant passages',()=>{
  const noise=Array.from({length:12},(_,i)=>p('Shipping notes','N'+i));
  const input=query([...noise,a]);
  assert.deepEqual(inspect(input,[...noise.slice(1),a].map(hit)),{status:'complete',selected:[h],reasons:[]});
  assert.deepEqual(inspect(input,noise.map(hit)).reasons,['OUTSIDE_SHORTLIST']);
  for(const hits of [[],[h,h],[a],[null],new Array(1),input.passages.map(hit),
      ...['id','revision','startByte','endByte'].map(k=>[{...h,[k]:typeof h[k]==='string'?'b':h[k]+1}])])
    invalid(input,hits);
  invalid(query([a,a]),[h]);
});

test('Unicode lengths and intersecting ranges',()=>{
  const text=p('e\u0301雪🌙','A','v2',9);
  const slice=p('雪','A','v2',12);
  assert.ok(validate(query([text,slice]),[hit(slice)]));
  invalid(query([text,{...slice,text:'火'}]),[hit(slice)]);
  invalid(query([{...text,endByte:9+text.text.length}]),[hit(text)]);
  invalid(query([p('\ud800')]),[hit(p('\ud800'))]);
});

test('shape and budgets',()=>{
  for (const x of [null,{}, {...query([a]),k:12},q(' ',[a]),q('é'.repeat(257),[a]),
      query([{...a,extra:1}]),query([{...a,startByte:-1}]),query(Array(501).fill(a))]) invalid(x,[h]);
  const big=p('x'.repeat(1048576),'Big');
  assert.ok(validate(q('é'.repeat(256),[big]),[hit(big)]));
  invalid(query([a,big]),[h]);
});

test('pool conflict outside shortlist',()=>{
  const r=inspect(query([a,p('Mia may not edit maps.','B')]),[h]);
  assert.deepEqual(r,{status:'ambiguous',selected:[],reasons:['OPPOSED_TERMS']});
});
