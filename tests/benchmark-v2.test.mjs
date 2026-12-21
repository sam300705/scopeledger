import test from 'node:test';
import assert from 'node:assert/strict';
import { audit, project } from '../research/benchmark-v2/design.mjs';
import practice from '../research/benchmark-v2/practice.json' with {type:'json'};
const excluded = {clients:['atlas'],templates:['audio'],sources:['f'.repeat(64)]};
function fixture() {
  return Array.from({length:24},(_,i)=>({
    family:'f'+i, client:'c'+i, template:'t'+i,
    partition:i<10?'development':i<16?'validation':'locked',
    sources:[i.toString(16).padStart(64,'0')],
    items:Array.from({length:6},(_,j)=>({
      id:'i'+i+'_'+j,pair:'p'+i+'_'+Math.floor(j/2),variant:j%2?'b':'a'
    }))
  }));
}
test('simulated allocation and digest',()=>{
  const result=audit(fixture(),excluded);
  assert.deepEqual(result.counts,{development:10,validation:6,locked:8});
  assert.equal(result.decisions,144);
  assert.equal(result.pairs,72);
  assert.deepEqual(result,audit(fixture(),excluded));
  const rows=fixture();
  rows[0].client='changed';
  assert.notEqual(result.digest,audit(rows,excluded).digest);
});
test('reject overlap, exposure, wrong counts, duplicate items and broken pairs',()=>{
  for(const change of [
    (a,b)=>a.client=b.client,(a,b)=>a.template=b.template,(a,b)=>a.sources=b.sources,
    (a,b)=>a.family=b.family,a=>a.client='atlas',a=>a.sources=excluded.sources,
    a=>a.partition='development',a=>a.items.pop(),a=>a.items[0].variant='b',
    (a,b)=>a.items[0].id=b.items[0].id,(a,b)=>a.items[0].pair=b.items[0].pair,
    a=>a.items[0].label='in',a=>a.sources=['bad']
  ]) {
    const rows=fixture();
    change(rows[23],rows[0]);
    assert.throws(()=>audit(rows,excluded));
  }
  assert.throws(()=>audit(fixture(),{...excluded,sources:[]}));
});
test('each practice pair changes exactly one input',()=>{
  for(const [i,key] of [[0,'K'],[2,'T'],[4,'request']]){
    const [a,b]=practice.items.slice(i,i+2);
    assert.deepEqual(Object.keys(a).filter(k=>k!=='id' && a[k]!==b[k]),[key]);
  }
});
test('inclusive knowledge and effective cutoffs, no hidden metadata',()=>{
  const family=structuredClone(practice);
  family.events[0].gold='secret';
  const packets=family.items.map(i=>project(family,{...i,label:'secret'}));
  assert(!JSON.stringify(packets).includes('secret'));
  const visible=id=>packets.map(p=>p.evidence.some(e=>e.id===id));
  assert.deepEqual(visible('release'),[false,true,true,true,true,true]);
  assert.deepEqual(visible('rider'),[false,false,false,true,false,false]);
  assert.deepEqual(visible('fault'),[false,false,true,true,true,true]);
  assert.deepEqual(packets[4].evidence,packets[5].evidence);
});
test('malformed clocks and duplicate anchors fail closed',()=>{
  const family=structuredClone(practice);
  assert.throws(()=>project(family,{...family.items[0],K:'yesterday'}));
  family.events.push(family.events[0]);
  assert.throws(()=>project(family,family.items[0]));
});
