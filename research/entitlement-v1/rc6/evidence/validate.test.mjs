import test from 'node:test';
import assert from 'node:assert/strict';
import {passage,hit,query} from './fixtures.mjs';
import {validate} from './validate.mjs';

const p = passage('Café 🌍 e\u0301','Doc','v2',5);
const q = query('Who?',p);
const h = hit(p);
function fail(input,hits,reason) {
  assert.deepEqual(validate(input,hits),{status:'insufficient',reasons:[reason]});
}

test('exact UTF-8 lengths, nonzero offsets, astral and combining marks',()=>{
  assert.equal(validate(q,[h]).selected.has(p),true);
  for (const patch of [{endByte:5+p.text.length},{startByte:-1},{endByte:2**53},
                        {text:'\ud800'},{revision:''},{id:'a/b'},{private:true}])
    fail(query('Who?',{...p,...patch}),[h],'INVALID_PASSAGE');
});

test('no fuzzy identity or duplicate fallback',()=>{
  for (const patch of [{id:'doc'},{revision:'v1'},{startByte:6},{endByte:h.endByte+1}])
    fail(q,[{...h,...patch}],'UNKNOWN_HIT');
  fail(query('Who?',p,{...p}),[h],'DUPLICATE_PASSAGE');
  fail(q,[h,{...h}],'DUPLICATE_HIT');
  fail(q,[],'NO_HITS');
  for (const bad of [[p],null,[null],new Array(1),[h,h,h,h],[{...h,extra:1}]])
    fail(q,bad,'INVALID_HIT');
});

test('malformed and sparse queries fail closed',()=>{
  for (const bad of [null,{}, {...q,k:1},{...q,passages:new Array(1)}, {...q,query:' '},
                      {...q,query:'\ud800'},{...q,scope:'x'}]) fail(bad,[h],'INVALID_QUERY');
  let touched = false;
  fail({...q,get query(){touched=true;}},[h],'INVALID_QUERY');
  assert.equal(touched,false);
});

test('query, count and total byte ceilings',()=>{
  assert.ok(validate({...q,query:'é'.repeat(256)},[h]).selected);
  fail({...q,query:'é'.repeat(257)},[h],'INVALID_QUERY');
  const pool = Array.from({length:500},(_,i)=>passage('x','D'+i));
  assert.ok(validate(query('?',...pool),[hit(pool[0])]).selected);
  fail(query('?',...pool,p),[h],'INVALID_QUERY');
  const large = passage('é'.repeat(524288));
  assert.ok(validate(query('?',large),[hit(large)]).selected);
  fail(query('?',large,p),[h],'INVALID_PASSAGE');
});

test('overlapping excerpts must agree in bytes per revision',()=>{
  const a = passage('aébc'), b = passage('é','Atlas','r1',1);
  assert.ok(validate(query('?',b,a),[hit(b)]).selected);
  fail(query('?',a,passage('zz','Atlas','r1',2)),[hit(a)],'INCONSISTENT_SOURCE');
  assert.ok(validate(query('?',a,passage('zz','Atlas','r2',2)),[hit(a)]).selected);
});

test('mixed malformed lists have deterministic failure precedence',()=>{
  const unknown = {...h,id:'Missing'};
  for (const hits of [[null,unknown],[unknown,null]]) fail(q,hits,'INVALID_HIT');
  for (const hits of [[h,h,unknown],[unknown,h,h]]) fail(q,hits,'UNKNOWN_HIT');
  for (const xs of [[p,p,null],[null,p,p]]) fail(query('?',...xs),[h],'INVALID_PASSAGE');
});
