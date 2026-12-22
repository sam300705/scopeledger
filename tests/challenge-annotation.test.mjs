import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {coordinator} from '../research/challenge/annotate.mjs';
import {packet} from '../research/annotation/schema.mjs';

function setup(t){
  const root=mkdtempSync(join(tmpdir(),'annotation-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const p={...packet('l1','A'),secret:'LEAK'};
  p.evidence[0].hidden='LEAK';
  return {p,api:coordinator(root,[{id:'case',family:'LEAK',ref:'LEAK',p}])};
}
const load=file=>JSON.parse(readFileSync(file,'utf8'));
function fill(form,rationale){
  const {id,text}=form.packet.evidence[0];
  return JSON.stringify({...form.response,label:'INSUFFICIENT_EVIDENCE',question:'Which register?',
    confidence:'low',work:'unclear',completeness:'uncertain',exception:'Review',next:'Verify',
    rationale,elapsedMs:0,submittedAt:form.packet.K,
    citations:[{id,side:'support',start:0,end:[...text].length,quote:text}]});
}

test('Challenge packet isolation, stale clocks, import integrity and role binding',t=>{
  const {p,api}=setup(t);
  assert.throws(()=>api.issue('../case','A'));
  assert.throws(()=>api.issue('case','C'));
  const file=api.issue('case','A');
  const a=load(file);
  assert(!JSON.stringify(a).includes('LEAK'));
  assert(!a.opinions);
  assert.throws(()=>api.issue('case','A'));
  assert.throws(()=>api.collect('case','B',fill(a,'Private opinion')));
  const raw=fill(a,'Private opinion');
  const changed=JSON.parse(raw);
  changed.citations[0].end--;
  assert.throws(()=>api.collect('case','A',JSON.stringify(changed)));
  api.collect('case','A',raw);
  const b=load(api.issue('case','B'));
  assert(!JSON.stringify(b).includes('Private opinion'));
  assert.throws(()=>api.collect('case','B',raw));
  for(const field of ['K','T']){
    const saved=p[field];
    p[field]='2010-01-01T00:00:00.000Z';
    assert.throws(()=>api.verify('case','A'),/visible evidence/);
    p[field]=saved;
  }
  writeFileSync(file,'{}');
  assert.throws(()=>api.verify('case','A'),/Issued form changed/);
});

test('Challenge adjudication binds two original responses and preserves independent agreement',t=>{
  const {api}=setup(t);
  const a=load(api.issue('case','A'));
  const original=' '+fill(a,'First opinion');
  const path=api.collect('case','A',original);
  assert.throws(()=>api.issue('case','J'));
  const b=load(api.issue('case','B'));
  api.collect('case','B',fill(b,'Second opinion'));
  const before=api.summary();
  const j=load(api.issue('case','J'));
  assert.deepEqual(j.opinions.map(r=>r.rationale),['First opinion','Second opinion']);
  api.collect('case','J',fill(j,'Final opinion'));
  assert.equal(api.verify('case','J').response.rationale,'Final opinion');
  assert.deepEqual(api.summary(),before);
  assert.throws(()=>api.collect('case','J',fill(j,'Revised')));
  assert.throws(()=>api.collect('case','A',fill(a,'Revised')));
  assert.equal(load(path).record.original,original);
  const changed=load(path);
  changed.record.original+=' ';
  writeFileSync(path,JSON.stringify(changed));
  assert.throws(()=>api.verify('case','J'),/Changed receipt/);
  assert.equal(api.summary().firstPassOnly.invalid,1);
});

test('Each authored challenge issues only its packet with stable source IDs and role-specific version',async t=>{
  const {challenges}=await import('../research/challenge/audit.mjs');
  const root=mkdtempSync(join(tmpdir(),'challenge-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const api=coordinator(root,challenges);
  const seen=new Set();
  for(const {id,p} of challenges){
    for(const role of ['A','B']){
      const form=load(api.issue(id,role));
      assert.deepEqual(Object.keys(form).sort(),['labels','packet','response','warning']);
      const {slot,id:opaque,version,...visible}=form.packet;
      assert.deepEqual(visible,p);
      assert.equal(slot,role);
      assert(!seen.has(opaque)&&!seen.has(version));
      seen.add(opaque);
      seen.add(version);
    }
  }
  assert.equal(seen.size,40);
});
