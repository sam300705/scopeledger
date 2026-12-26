import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {retrieve} from './retrieve.mjs';
import {checks,passages} from './stress.mjs';
import {cases} from './challenge.mjs';
import {corpus} from '../rc3/assurance/audit.mjs';
import {open} from '../rc3/core/store.mjs';
import {scope,input,config,start,terms} from '../rc3/lab/examples.mjs';
import {binding,decide} from '../rc3/core/decision.mjs';

const load=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const baseline=load('baseline.json'),candidate=load('candidate.json');
for(const name of ['rc3','challenge'])test(name+' paired criteria',()=>{
 const a=baseline[name],b=candidate[name];
 assert.equal(b.total.invalidHits,0);
 assert.ok(b.total.negativeHits<a.total.negativeHits);
 assert.ok(b.total.mrrAt3>=a.total.mrrAt3);
 assert.equal(a.details.length,b.details.length);
 for(const [family,x] of Object.entries(a.families))assert.ok(b.families[family].recallAt3>=x.recallAt3);
 for(const [i,row] of b.details.entries()){
  assert.equal(row.index,a.details[i].index);
  assert.ok(row.coverage>=a.details[i].coverage);
 }
});
for(const [query,ids] of checks)test(query,()=>{
 assert.deepEqual(retrieve({query,passages,k:3}).map(h=>h.id).sort(),ids);
});
test('permutation and no mutation across all 522 questions',()=>{
 for(const {passages,query} of [...corpus(),...cases()]){
   const before=JSON.stringify(passages);
   const r=retrieve({passages,query,k:3});
   assert.deepEqual(r,retrieve({passages:passages.toReversed(),query,k:3}));
   assert.equal(JSON.stringify(passages),before);
   assert.deepEqual(retrieve({passages,query,k:1}),r.slice(0,1));
 }
});
test('validate even excluded rows before ranking',()=>{
 for(const q of [null,{query:'May Ana return prints?',k:0,passages},
 {query:'x'.repeat(513),k:1,passages},{query:'May Ana return prints?',k:3,passages:[...passages,passages[1]]},
 {query:'May Ana return prints?',k:3,passages:[...passages,{...passages[1],endByte:0}]}])
 assert.throws(()=>retrieve(q),TypeError);
});
test('search cannot grant authority, change history or bypass access',()=>{
 const access={...scope,allowed:true,editor:true,epoch:1},db=open(':memory:',scope,()=>access);
 try{
  db.publish(input([...terms,'Deny R consume 3 rounds.']),start,start,0);
  const args=[config.T,config.K,binding(config)];
  const token=db.approve(...args,1);
  const before=decide(db,config,token,5);
  assert.equal(before.decision.outcome,'clarify');
  assert.ok(db.search(...args,token,retrieve,'consume rounds').length);
  assert.deepEqual(decide(db,config,token,5),before);
  assert.throws(()=>db.search(...args,token,q=>{access.epoch++;return retrieve(q);},'consume'),/ACCESS/);
  access.allowed=false;
  let called=false;
  assert.throws(()=>db.search(...args,token,()=>{called=true;},'consume'),/ACCESS/);
  assert.equal(called,false);
 }finally{db.close();}
});
test('valid compatibility expansion and speaker pronouns',()=>{
 const query='Can Ana return '+'㍿'.repeat(100);
 assert.doesNotThrow(()=>retrieve({query,passages,k:3}));
 assert.ok(retrieve({query:'Can I return prints?',passages,k:3}).length);
});
