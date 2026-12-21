import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {addendum,collect,locked,read,summary} from '../research/annotation/store.mjs';
import {issue,rehearse} from '../research/annotation/tool.mjs';
import {simulated} from '../research/annotation/simulation.mjs';

function fresh(t){
  const root=mkdtempSync(join(tmpdir(),'SIMULATED-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return root;
}
const sample=slot=>JSON.stringify(simulated('p1',slot),null,2);

test('SIMULATED lock separate originals, require both for release and resolution, detect edits',t=>{
  const root=fresh(t);
  const submit=slot=>collect(root,'p1',slot,sample(slot),true);
  assert.throws(()=>collect(root,'../p1','A',sample('A')));
  assert.throws(()=>collect(root,'p1','A',sample('B')));
  assert.throws(()=>issue(root,'p1','J'));
  const a=submit('A');
  const first=read(a);
  assert.equal(JSON.parse(first).record.original,sample('A'));
  assert.throws(()=>submit('A'),{code:'EEXIST'});
  assert.throws(()=>submit('J'));
  assert.throws(()=>issue(root,'p1','J'));
  submit('B');
  const before=summary(root);
  const html=read(issue(root,'p1','J'));
  assert.ok(html.includes(simulated('p1','A').label));
  submit('J');
  assert.throws(()=>submit('J'),{code:'EEXIST'});
  assert.deepEqual(summary(root),before);
  assert.deepEqual(locked(root,'p1','J').response,simulated('p1','J'));
  assert.equal(read(a),first);
  assert.throws(()=>addendum(root,'p1','A',sample('A'),3));
  addendum(root,'p1','A',sample('A'),2);
  assert.throws(()=>addendum(root,'p1','A',sample('A'),2));
  assert.deepEqual(summary(root),before);
  const edited=JSON.parse(first);
  edited.record.original+=' ';
  writeFileSync(a,JSON.stringify(edited));
  assert.throws(()=>locked(root,'p1','J'));
  assert.notDeepEqual(summary(root),before);
  symlinkSync(a,join(root,'link'));
  assert.throws(()=>read(join(root,'link')));
});

test('SIMULATED offline two-family rehearsal is repeatable',t=>{
  const root=fresh(t);
  const first=read(rehearse(root));
  assert.equal(JSON.parse(first).finalized,12);
  assert.equal(first,read(rehearse(root)));
});
