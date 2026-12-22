import test from 'node:test';
import assert from 'node:assert/strict';
import {challenges} from '../research/challenge/audit.mjs';
import {hash,check,inspect} from '../research/challenge/check.mjs';

test('foreign family, scope substitution, bad quotes, duplicate and future evidence fail closed',()=>{
  const {p,ref}=challenges[0],expected=hash(p),c=ref.citations[0];
  check(p,expected,[c]);
  for(const citations of [[c,c],[challenges[2].ref.citations[0]],[{...c,quote:'fabricated'}],[{...c,start:1}]]){
    assert.throws(()=>check(p,expected,citations));
  }
  for(const key of ['contract','action','unit'])assert.throws(()=>check({...p,[key]:'changed'},expected,[]));
  for(const key of ['effective','recorded']){
    const q=structuredClone(p);
    q.evidence[0][key]='2027-01-01T00:00:00.000Z';
    assert.throws(()=>check(q,hash(q),[]));
  }
});

test('separate unsigned, polarity, span, selection and retrieval failures',()=>{
  const ref=['a','b','c','d'].map(id=>({id,side:'oppose',start:0,end:1,quote:'x'}));
  const result=inspect(ref,[{...ref[0],side:'support'},{...ref[1],end:3}],ref.slice(0,3));
  assert.deepEqual([result.unsigned,result.correct,result.exact,result.contraryMisses],[2,1,0,3]);
  assert.deepEqual(result.misses.map(x=>x.failure),['polarity','selection','retrieval']);
});
