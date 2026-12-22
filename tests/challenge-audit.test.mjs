import test from 'node:test';
import assert from 'node:assert/strict';
import {audit,challenges,extract,inventory} from '../research/challenge/audit.mjs';
import {families} from '../research/challenge/corpus.mjs';
import {labels} from '../research/annotation/schema.mjs';

test('public coordinator inventory keeps five linked lineages outside all private partitions',()=>{
  const inv=inventory();
  assert.equal(inv.length,10);
  assert.equal(new Set(inv.map(r=>r.packet)).size,10);
  assert.equal(new Set(inv.map(r=>r.lineage)).size,5);
  for(const f of families){
    const linked=inv.filter(r=>r.family===f.family);
    assert.equal(linked.length,2);
    assert.equal(linked[0].lineage,linked[1].lineage);
    assert(linked.every(r=>r.partition==='public-training'));
  }
});

test('neutral action slices, visible source ownership and signed half-open spans',()=>{
  const seen=new Set();
  for(const {p,ref,id} of challenges){
    assert.equal([...p.request].slice(p.start,p.end).join(''),p.action);
    assert.deepEqual(Object.keys(p).sort(),[
      'schema','language','request','action','start','end','T','K','contract','obligation','period','unit','demand','rule','evidence'
    ].sort());
    assert(labels.includes(ref.label));
    if(ref.covered!==null)assert.equal(ref.covered+ref.excess,p.demand);
    for(const e of p.evidence){
      assert(e.effective<=p.T&&e.recorded<=p.K);
      assert(!seen.has(e.id));
      seen.add(e.id);
      assert.deepEqual(Object.keys(e).sort(),['effective','id','recorded','text']);
    }
    const fields=inventory().find(r=>r.id===id).fields;
    for(const r of [...ref.citations,...fields]){
      const e=p.evidence.find(s=>s.id===r.id);
      assert(e);
      assert.equal([...e.text].slice(r.start,r.end).join(''),r.quote);
      if('side' in r)assert(['support','oppose'].includes(r.side));
    }
  }
});

test('future release, correction, revised schedule and retracted register rematerialize only at cutoff',()=>{
  for(const [f,text,clock] of [['relay','released H7','K'],['press','Void P3','T'],
    ['field','supersedes Mercury','K'],['beacon','Audit retraction','K']]){
    const [first,last]=challenges.filter(c=>c.family===f).map(c=>c.p);
    const visible=p=>p.evidence.some(e=>e.text.includes(text));
    assert(!visible(first)&&visible(last));
    assert(first[clock]<last[clock]);
    assert.equal(first.action,last.action);
    assert.equal(first[clock==='T'?'K':'T'],last[clock==='T'?'K':'T']);
  }
});

test('recognizer counts Unicode code points, keeps repeated spans and rejects out-of-grammar text',()=>{
  const text='🚧 Three signed pages. Three signed pages.';
  const fields=extract([{id:'opaque',text}]);
  assert.deepEqual(fields.map(f=>[f.start,f.end]),[[2,20],[22,40]]);
  assert.deepEqual(extract([{id:'x',text:'Do not grant access.'}]),[]);
});

test('SIMULATED audit replays exactly with separate assisted splits and closed field denominators',async()=>{
  const report=await audit();
  assert.deepEqual(await audit(),report);
  const {fields,arithmetic}=report;
  assert.equal(fields.expected,fields.exact+fields.misses.length);
  assert.equal(fields.detected,fields.exact+fields.unexpected.length);
  assert.equal(fields.expected,inventory().flatMap(r=>r.fields).length);
  assert.deepEqual(arithmetic.map(({id,covered,excess})=>[id,covered,excess]),[
    ['q01',2,1],['q02',3,0],['q03',1,1],['q04',2,0],['q09',3,0]
  ]);
  assert(arithmetic.every(r=>r.exact&&r.status==='calculated'));
});
