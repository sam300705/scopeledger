// No admission path to genuine study partitions exists in this release.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit} from '../benchmark-v2/design.mjs';
import {cases,packet,validate} from '../annotation/schema.mjs';
import {hash,locked} from '../annotation/store.mjs';
import {simulated} from '../annotation/simulation.mjs';

export const datasetVersion='public-pairs-v1';
export const armRegistry=Object.freeze({
  A0:Object.freeze({slot:'A',version:'manual-sheet-v1'}),
  A1:Object.freeze({slot:'B',version:'checklist-v1'})
});
const sources=['../benchmark-v2/practice.json','../annotation/localization.json'];
export const sourceHashes=sources.map(path=>hash(readFileSync(new URL(path,import.meta.url))));

// Metadata lint only. A passing structural audit cannot authorize evaluation.
export function auditPrivate(rows,excluded){
  const exposed=new Set(cases.flatMap(c=>[c.id,c.family,c.pair,packet(c.id,'A').id,packet(c.id,'B').id]));
  const known=new Set(sourceHashes);
  for(const c of cases){
    const p=packet(c.id,'A');
    for(const text of [p.request,...p.evidence.map(e=>e.text)])known.add(hash(text));
  }
  const auditResult=audit(rows,excluded);
  for(const row of rows){
    assert(![row.family,row.client,row.template,...row.items.flatMap(i=>[i.id,i.pair])].some(x=>exposed.has(x)),
      'Public training lineage');
    assert(row.sources.every(s=>!known.has(s)),'Known public source');
  }
  return {...auditResult,admitted:false};
}

export function dataset(mode,referenceRoot){
  assert(['SIMULATED','REHEARSAL'].includes(mode),'Private studies not admitted');
  assert.equal(mode==='REHEARSAL',!!referenceRoot,'Use separate locked rehearsal references');
  return cases.map(c=>{
    const p=packet(c.id,'J');
    const ref=mode==='SIMULATED'?simulated(c.id,'J'):locked(referenceRoot,c.id,'J').response;
    validate(p,ref);
    return {...c,ref,deficit:c.id==='l5'?1:c.id==='l6'?0:null};
  });
}

export function assertSchedule(rows){
  assert(rows.length>0,'Empty evaluation');
  const ids=new Set(),pairs=new Map();
  for(const {id,family,pair,partition,variant} of rows){
    assert(!ids.has(id),'Repeated case');
    ids.add(id);
    assert.equal(partition,'public');
    const group=pairs.get(pair)??{family,variants:new Set()};
    assert(group.family===family&&!group.variants.has(variant)&&['a','b'].includes(variant),'Broken pair');
    group.variants.add(variant);
    pairs.set(pair,group);
  }
  for(const g of pairs.values())assert.equal(g.variants.size,2,'Split pair');
}

export function exact(value,fields){
  assert(value&&typeof value==='object'&&!Array.isArray(value),'Expected record');
  assert.deepEqual(Object.keys(value).sort(),[...fields].sort(),'Unexpected fields');
}

export function simulatedInput(){
  return {mode:'SIMULATED',version:datasetVersion,arms:Object.entries(armRegistry).map(([code,{slot,version}])=>({
    code,version,outputs:cases.map(({id})=>({
      assignment:packet(id,slot),response:simulated(id,slot)
    }))
  }))};
}

// Production-style adapters must never receive a reference or a sibling.
// The new adapter receives only a clone of its own visible projection.
export function runAdapter(code,adapter,registry=armRegistry){
  assert(Object.hasOwn(registry,code),'Unregistered workflow');
  const {slot,version}=registry[code];
  return {code,version,outputs:cases.flatMap(({id})=>{
    const assignment=packet(id,slot);
    const response=adapter(structuredClone(assignment));
    return response===undefined?[]:[{assignment,response}];
  })};
}
