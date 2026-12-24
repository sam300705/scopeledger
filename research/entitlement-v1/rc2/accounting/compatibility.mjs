import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {project} from './index.mjs';
import {project as lead} from '../../balance/index.mjs';
import {generate} from '../../reference-balance/generate.mjs';
import {act,events} from '../../reference-balance/fixtures.mjs';
import {valid,invalid} from '../../reference-balance/vectors.mjs';

const old=execFileSync('git',['show','e6d04969fc035a48d634f7ab4ae517445673fe5a:research/entitlement-v1/balance/index.mjs']);
const {project:historical}=await import('data:text/javascript;base64,'+old.toString('base64'));
const tie=[act(1,'grant',1),{...act(2,'reserve',1),sequence:1}];
assert.deepEqual([tie,tie.toReversed()].map(v=>historical(v).reason),['ORDER_UNKNOWN','BALANCE_CONFLICT']);
for(const v of [tie,tie.toReversed()]) {
  assert.equal(lead(v).reason,'ORDER_UNKNOWN');
  assert.equal(project(v).reason,'ORDER');
}
let count=0, past=0;
function compare(input){
  const actual=project(input);
  for(const fn of [lead,historical]){
    const result=fn(input);
    if(fn===historical && result.ok!==actual.ok){past++;continue;}
    assert.equal(result.ok,actual.ok);
    if(result.ok) assert.deepEqual(result.steps,actual.steps);
  }
  count++;
}
for(const [v] of valid) compare(events(v));
for(const v of invalid) compare(events(v));
for(let n=1;n<=100;n++) for(let q=1;q<=n;q++) {
  const prefix=[['grant',n],['reserve',n],['convert',q,2]];
  compare(events([...prefix,...(q<n?[['release',n-q,2]]:[])]));
  compare(events([...prefix,['release',n-q+1,2]]));
}
assert.equal(past,2);
for(let i=0;i<10000;i++) compare(generate(i));
assert.equal(past,2);
assert.equal(count,20125);
console.log({count,historicalZeroDifferences:past,correctedMismatches:0});
