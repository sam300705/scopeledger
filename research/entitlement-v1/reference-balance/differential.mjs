// Load only the reviewed, self-contained balance module as a disposable data URL.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {project} from './index.mjs';
import {generate,minimize,SEED} from './generate.mjs';
import {valid} from './vectors.mjs';
import {events,act,day} from './fixtures.mjs';

const sha='e6d04969fc035a48d634f7ab4ae517445673fe5a';
const copy=execFileSync('git',['show',sha+':research/entitlement-v1/balance/index.mjs']);
const {project:lead}=await import('data:text/javascript;base64,'+copy.toString('base64'));
const reasons=new Map();
let accepted=0, rejected=0, differingOrder=0;
function disagree(rows) {
  const a=project(rows), b=lead(rows);
  return a.ok!==b.ok || a.ok && !isDeepStrictEqual(a,b);
}
function check(rows,seed) {
  const before=structuredClone(rows);
  const a=project(rows),b=lead(rows);
  assert.deepEqual(rows,before);
  assert.deepEqual(project(rows.toReversed()),a);
  assert.deepEqual(lead(rows),b);
  const reversed=lead(rows.toReversed());
  if(!isDeepStrictEqual(b,reversed)){
    assert.ok(!b.ok && !reversed.ok);
    differingOrder++;
  }
  if(disagree(rows) || disagree(rows.toReversed())){
    const minimal=minimize(rows,x=>disagree(x)||disagree(x.toReversed()));
    assert.fail(JSON.stringify({seed,minimal}));
  }
  if(a.ok){
    accepted++;
    for(const step of b.steps) assert.equal(step.granted,step.available+step.held+step.consumed);
  } else {
    rejected++;
    assert.deepEqual(Object.keys(b).sort(),['ok','reason']);
    const pair=a.reason+'/'+b.reason;
    reasons.set(pair,(reasons.get(pair)??0)+1);
  }
  assert.deepEqual(rows,before);
}
for(let i=0;i<10000;i++) check(generate(i),SEED+i);
for(const [v] of valid) check(events(v),'locked');
const chronological=events([['grant',2],['reserve',2],['release',1,2],['convert',1,2]]);
chronological.forEach((e,i)=>{ e.effectiveAt=day(i+1); e.sequence=0; });
check(chronological.toReversed(),'dates');
console.log({sha,accepted,rejected,differingOrder,reasons:Object.fromEntries(reasons)});
// Both schedules are denied. Is the reason itself stable before intake sorting?
const tie=[act(1,'grant',1),{...act(2,'reserve',1),sequence:1}];
const unstable = rows => lead(rows).reason!==lead(rows.toReversed()).reason;
const minimal=minimize(tie,unstable);
console.log('tie',minimal.length,project(tie),lead(tie),lead(tie.toReversed()));
assert.equal(minimal.length,2);
assert.ok(unstable(minimal));
