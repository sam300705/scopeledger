import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packet} from '../research/annotation/schema.mjs';
import {project} from '../research/benchmark-v2/design.mjs';
import {load,infer,neutral,quality,response} from '../research/pipeline/local.mjs';

test('precision uses actual returns and empty is unavailable',()=>{
  assert.deepEqual(quality([{id:'a'},{id:'z'}],['a','b','c'],3),
    {correct:1,returned:2,expected:3,precision:0.5,recall:1/3});
  assert.equal(quality([],['a'],1).precision,null);
});
test('role neutral, unsupported and empty abstain, bad clocks rejected',async()=>{
  const p=neutral(packet('p1','A'));
  assert.deepEqual(p,neutral(packet('p1','B')));
  for(const edit of [{language:'fr'},{unit:'hour'},{evidence:[]}]){
    assert.deepEqual(response(p,await infer({...p,...edit},null)),{abstain:true});
  }
  for(const key of ['effective','recorded']){
    const bad=structuredClone(p);
    bad.evidence[0][key]='2030-01-01T00:00:00.000Z';
    await assert.rejects(infer(bad,null));
  }
});
test('real MiniLM replay ignores hidden amendments and cancellations',async()=>{
  const source=JSON.parse(readFileSync('research/benchmark-v2/practice.json'));
  const model=await load();
  try{
    for(const index of [0,2]){
      const run=async data=>{
        const p=neutral(packet(data.items[index].id,'B'));
        const {evidence}=project(data,data.items[index]);
        const {ms,...stable}=await infer({...p,evidence},model);
        return stable;
      };
      const edit=structuredClone(source);
      edit.events.find(e=>e.id===(index?'rider':'release')).text='All pickups excluded';
      assert.deepEqual(await run(source),await run(edit));
    }
  }finally{await model.release()}
});
test('frozen public run has scoped candidates and no invented numeric decisions',()=>{
  const {rows,decisions}=JSON.parse(readFileSync('docs/research-v2/GOAL-7-SIMULATED.json'));
  assert.equal(rows.length,12);
  for(const row of rows){
    const p=packet(row.id,'B');
    for(const hit of [...Object.values(row.rankings).flat(),...row.citations])
      assert(p.evidence.some(e=>e.id===hit.id));
    if(p.demand!==null)assert.equal(decisions.find(d=>d.arm==='A3'&&d.id===row.id).status,'abstained');
  }
});
