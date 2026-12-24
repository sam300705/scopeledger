import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from './index.mjs';
import {valid,invalid,publicActs} from './vectors.mjs';
import {events,scope} from './fixtures.mjs';

function blocked(input) {
  const result = project(input);
  assert.equal(result.ok,false);
  assert.deepEqual(Object.keys(result).sort(),['ok','reason']);
  assert.equal(typeof result.reason,'string');
}
for (const [i,[input,expected]] of valid.entries()) test('locked trace '+i,()=>{
  const acts = events(input);
  const before = structuredClone(acts);
  const result = project(acts);
  assert.deepEqual(result,{ok:true,steps:expected.map(([granted,held,consumed,available],j)=>
    ({event:'e'+(j+1),granted,held,consumed,available}))});
  assert.deepEqual(project(acts.toReversed()),result);
  assert.deepEqual(acts,before);
  assert.throws(()=>result.steps[0].held=3);
  assert.throws(()=>result.steps.pop());
});
for (const [i,rows] of invalid.entries()) test('locked rejection '+i,()=>blocked(events(rows)));

test('defensive guards with no partial state',()=>{
  const [g,h] = events(publicActs);
  for(const patch of [{id:g.id},{key:g.key},{sequence:1},{sequence:-1},{sequence:1.5},
    {sequence:2**53},{units:'1'},{units:NaN},{units:Infinity},{verified:false},
    {action:'replace'},{effectiveAt:scope.endExclusive},{recordedAt:'bad'},
    {target:g.id},{actor:''},{evidence:[]},{extra:true}]){
    blocked([g,{...h,...patch}]);
  }
  for(const key of Object.keys(scope)) blocked([g,{...h,scope:{...scope,[key]:'other'}}]);
  for(const input of [null,{},[null],[g,null]]) blocked(input);
});
test('zero sequence and effective time precede ID order',()=>{
  const [g,h] = events(publicActs);
  const later = {...h,effectiveAt:'2026-03-02T00:00:00.000Z',sequence:0,id:'a'};
  assert.equal(project([later,g]).steps[1].held,5);
});
