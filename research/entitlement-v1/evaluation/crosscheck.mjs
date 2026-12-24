// Run only against manually reviewed public reference modules.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve as path} from 'node:path';
import {project} from '../balance/index.mjs';

const load = name=>import(pathToFileURL(path(process.argv[2],name+'.mjs')).href);
const {project:reference}=await load('index');
const {valid,invalid}=await load('vectors');
const {events}=await load('fixtures');
const differences=[];
let total=0;
function compare(rows,expected){
  const input=events(rows);
  const before=structuredClone(input);
  const a=project(input),b=reference(input);
  assert.deepEqual(input,before);
  assert.equal(b.ok,expected);
  if(a.ok!==b.ok) differences.push(total);
  else if(a.ok) assert.deepEqual(a.steps,b.steps);
  total++;
}
for(const [rows] of valid) compare(rows,true);
for(const rows of invalid) compare(rows,false);
for(let n=1;n<=100;n++){
  for(let a=1;a<=n;a++) {
    const prefix=[['grant',n],['reserve',n],['convert',a,2]];
    compare([...prefix,...(a<n?[['release',n-a,2]]:[])],true);
    compare([...prefix,['release',n-a+1,2]],false);
  }
}
console.log({total,differences});
assert.deepEqual(differences,[]);
if(process.argv.includes('--seeded')){
  const {generate,SEED}=await load('generate');
  let mismatches=0;
  for(let i=0;i<10000;i++){
    const rows=generate(i);
    const a=project(rows), b=reference(rows);
    if(a.ok!==b.ok){
      if(mismatches++===0) console.log('First divergent seed',SEED+i);
    } else if(a.ok) assert.deepEqual(a.steps,b.steps);
  }
  console.log({seed:SEED,histories:10000,mismatches});
  assert.equal(mismatches,0);
}
