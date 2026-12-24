import test from 'node:test';
import assert from 'node:assert/strict';
import {session,verifyLog} from '../api/index.mjs';
import {build} from '../benchmarks/public.mjs';
import {inspect,segment,suggest,verifySuggestion} from '../evidence/index.mjs';
import {rank} from '../retrieval/index.mjs';
import {hash} from '../../integration/intake.mjs';
const access=()=>({scope:build('baseline').packet.scope,allowed:true,epoch:1});
const denied={outcome:'unavailable'};
for(const method of ['evaluate','suggest','search']){
  test(method+' requires authorization before load',()=>{
    let n=0;
    const api=session(()=>({...access(),allowed:false}),()=>n++);
    assert.deepEqual(api.request(method),denied);
    assert.equal(n,0);
  });
  test(method+' rechecks visibility before returning',()=>{
    const a=access(),x=build('baseline');
    const arg=method==='suggest'?suggest(x.packet.mandates[0].proof[0]):'release';
    const api=session(()=>a,()=>{a.epoch++;return x;});
    assert.deepEqual(api.request(method,arg),denied);
    assert.deepEqual(api.audit(),[]);
  });
}
for(const field of Object.keys(access().scope)){
  test('reject changed '+field,()=>{
    const a=access();
    a.scope[field]='other';
    assert.deepEqual(session(()=>a,()=>build('party')).request('evaluate'),denied);
  });
}
test('audit chain detects modification and truncation',()=>{
  const api=session(access,()=>build('baseline'));
  const r=api.request('evaluate');
  assert.throws(()=>r.amounts.covered=200);
  api.request('search','consume');
  const log=structuredClone(api.audit()),head=log.at(-1).digest;
  assert.ok(verifyLog(log,head));
  assert.ok(!JSON.stringify(log).includes('consume'));
  assert.ok(!verifyLog(log.slice(0,1),head));
  log[0].category='new';
  assert.ok(!verifyLog(log,head));
});
test('hidden rows are absent from results, retrieval and logs',()=>{
  const x=build('late');
  const hidden=session(access,()=>x);
  const absent=structuredClone(x);
  for(const k of ['sources','mandates']) absent.packet[k]=absent.packet[k].filter(m=>m.id!=='m-release');
  const other=session(access,()=>absent);
  for(const method of ['evaluate','search']) assert.deepEqual(hidden.request(method,'release'),other.request(method,'release'));
  assert.deepEqual(hidden.audit(),other.audit());
});
test('suggestion is inert and exact',()=>{
  const x=build('conflict');
  const api=session(access,()=>x);
  const {conflicts,proposals}=inspect(x.packet.sources);
  assert.deepEqual(conflicts,['R/release']);
  const before=api.request('evaluate');
  const item=proposals[0];
  assert.equal(api.request('suggest',item).status,'human-review-only');
  for(const patch of [{effect:'other'},{decision:'review'},{ref:{...item.ref,revision:'r3'}}])
    assert.deepEqual(api.request('suggest',{...item,...patch}),denied);
  assert.deepEqual(api.request('evaluate'),before);
});
for(const prefix of ['हिन्दी','é','e\u0301','🧩','\t  leading']){
  test('anchored after '+prefix,()=>{
    const text=prefix+';\r\nallow R release';
    const source={id:'a',revision:'r1',text,sha256:hash(text)};
    const ref=segment(source).at(-1);
    assert.equal(ref.startByte,Buffer.byteLength(prefix)+3);
    assert.equal(verifySuggestion([source],suggest(ref)).actor,'R');
    assert.throws(()=>segment({...source,text:text+' '}));
  });
}
test('no cherry-picked grant from qualified text',()=>{
  const text='Never allow R release';
  const source={id:'a',revision:'r1',text,sha256:hash(text)};
  const ref={...segment(source)[0],startByte:6,quote:text.slice(6)};
  assert.throws(()=>verifySuggestion([source],suggest(ref)));
});
for(const payload of [null,()=>{},NaN,Array(1001).fill(1),'X'.repeat(1500001),JSON.parse('['.repeat(20)+'0'+']'.repeat(20))]){
  test('opaque invalid input '+typeof payload,()=>{
    assert.deepEqual(session(access,()=>payload).request('evaluate'),denied);
  });
}
test('empty or oversized query rejected',()=>{
  for(const q of ['', 'x'.repeat(257),'term '.repeat(34)]) assert.throws(()=>rank([],q));
});
test('hybrid search finds public hold by synonym',()=>{
  const api=session(access,()=>build('baseline'));
  assert.equal(api.request('search','earmark').matches[0].ref.sourceId,'h');
});
