import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arch,platform} from 'node:os';
import {digest,freeze,load,infer,neutral} from '../pipeline/local.mjs';
import {reason,searchQuery} from '../reasoning/decision.mjs';
import {packet,cases} from '../annotation/schema.mjs';
import {dataset} from '../evaluation/dataset.mjs';
import {challenges,inventory} from './audit.mjs';
import {check,hash,verify,warning} from './check.mjs';
import {codes,variant} from './variants.mjs';
import {compare} from './score.mjs';

const files=['research/challenge/FREEZE','research/challenge/EXPERIMENT'];
verify(files);
const read=file=>JSON.parse(readFileSync(file));
const expected=read('research/challenge/inventory.json');
assert.deepEqual(inventory(),expected);
const prior=read('docs/research-v2/GOAL-10-SIMULATED.json');
const start=performance.now(),model=await load();
const timing={startupMs:performance.now()-start,actions:[]};
const items={legacy:[],challenge:[]};
async function execute(id,p,input){
  check(p,input,[]);
  const begin=performance.now();
  const {ms:firstMs,...A3}=await infer(structuredClone(p),model);
  const second=await infer(structuredClone(p),model,searchQuery(p));
  const first=A3.rankings.rrf,expanded=second.rankings.rrf;
  const t=performance.now();
  const A11=reason(p,expanded);
  const v=performance.now();
  const arms={A3,A11};
  for(const code of codes.slice(2))arms[code]=variant(code,p,A11,expanded);
  const end=performance.now();
  timing.actions.push({id,first:firstMs,second:second.ms,twoQueriesMs:t-begin,reasonMs:v-t,variantsMs:end-v});
  assert.equal(input,hash(p));
  return {id,input,first,second:expanded,arms};
}
try{
  for(const {id} of cases){
    const old=prior.predictions.find(r=>r.id===id);
    const item=await execute(id,neutral(packet(id,'B')),old.input);
    for(const code of ['A3','A11']){
      const {audit,...frozen}=old[code];
      assert.deepEqual(JSON.parse(JSON.stringify(item.arms[code])),frozen);
    }
    assert.deepEqual(item.second,old.A9.rankings.rrf);
    items.legacy.push(item);
  }
  for(const {id,p} of challenges)
    items.challenge.push(await execute(id,p,expected.find(r=>r.id===id).packet));
}finally{await model.release()}
const original=dataset('SIMULATED').map(({id,ref,family})=>({id,ref,family,p:neutral(packet(id,'B'))}));
const results={warning,config:freeze,hashes:Object.fromEntries(files.map(f=>[f,digest(readFileSync(f))])),
  interval:null,calibratedConfidence:null,cost:null,independentFamilies:0};
for(const [name,inputs] of [['legacy',original],['challenge',challenges]]){
  results[name]={packets:items[name].map(({id,input,first,second})=>({id,input,first,second})),
    scores:compare(items[name],inputs)};
}
console.error(JSON.stringify({...timing,node:process.version,arch:arch(),platform:platform()}));
console.log(JSON.stringify(results,null,2));
