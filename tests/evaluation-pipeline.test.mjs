import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join,dirname} from 'node:path';
import {mkdtempSync,rmSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {simulatedInput,armRegistry,runAdapter,assertSchedule,auditPrivate,sourceHashes} from '../research/evaluation/dataset.mjs';
import {evaluate} from '../research/evaluation/evaluate.mjs';
import {hash} from '../research/annotation/store.mjs';
import {rehearse} from '../research/annotation/tool.mjs';
import {cases} from '../research/annotation/schema.mjs';
import {csv,returns,writeReport} from '../research/evaluation/tool.mjs';

const config={replicates:50};
function temp(t){
  const dir=mkdtempSync(join(tmpdir(),'SIMULATED-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('SIMULATED schedule and training sources cannot be admitted to genuine studies',()=>{
  const exclusions={clients:['retired'],templates:['legacy'],sources:['f'.repeat(64)]};
  const rows=Array.from({length:24},(_,i)=>({
    family:'fam'+i,client:'client'+i,template:'template'+i,
    partition:i<10?'development':i<16?'validation':'locked',
    sources:[i.toString(16).padStart(64,'0')],
    items:Array.from({length:6},(_,j)=>({id:'d'+i+'_'+j,pair:'q'+i+'_'+Math.floor(j/2),variant:j%2?'b':'a'}))
  }));
  assert.equal(auditPrivate(rows,exclusions).admitted,false);
  for(const patch of [{family:'museum'},{client:'localization'},{template:'template1'},
    {sources:[sourceHashes[1]]},{sources:[]},{partition:'public'},{exposed:true}]){
    assert.throws(()=>auditPrivate([{...rows[0],...patch},...rows.slice(1)],exclusions));
  }
  assert.throws(()=>assertSchedule([]));
  assert.throws(()=>assertSchedule(cases.slice(1)));
  assert.throws(()=>assertSchedule([...cases,cases[0]]));
  assert.throws(()=>evaluate({...simulatedInput(),mode:'CONFIRMATORY'},config));
  assert.throws(()=>evaluate({...simulatedInput(),mode:'REHEARSAL'},config));
});

test('SIMULATED compare by assignment, reject stale or different visible inputs',()=>{
  const x=simulatedInput();
  const result=evaluate(x,config);
  x.arms[1].outputs.reverse();
  assert.deepEqual(evaluate(x,config),result);
  for(const key of ['request','action','contract','T','K','rule','unit','demand','evidence','reference']){
    const input=simulatedInput();
    input.arms[1].outputs[0].assignment[key]='mismatch';
    assert.throws(()=>evaluate(input,config));
  }
  const a=x.arms[1];
  a.outputs.push(a.outputs[0]);
  assert.throws(()=>evaluate(x,config));
  const s=result.report;
  assert.equal(s.matched,12);
  assert.equal(s.decision,'INSUFFICIENT_EVIDENCE');
  assert.equal(s.arms.A0.classification.accuracy.count,11);
  assert.equal(s.arms.A1.classification.accuracy.count,8);
  assert.equal(s.comparison.overall.difference.accuracy,-25);
  assert.equal(s.comparison.intervals['page.numericCoverage'].lower,null);
});

test('SIMULATED safety checks happen before matching, missing never becomes a zero split',()=>{
  const x=simulatedInput();
  x.arms[0].outputs.shift();
  x.arms[1].outputs[0].response.citations[0].id='fabricated';
  x.arms[1].outputs[1].response=null;
  const {report:r}=evaluate(x,config);
  assert.equal(r.matched,10);
  assert.equal(r.arms.A0.classification.missing.count,1);
  assert.equal(r.arms.A1.classification.invalid.count,2);
  assert.equal(r.arms.A1.evidence.fabricated,1);
  assert.equal(r.decision,'SAFETY_BLOCKED');
  x.arms[1].outputs=[];
  const blank=evaluate(x,config).report;
  assert.equal(blank.matched,0);
  assert.equal(blank.comparison.overall.difference.accuracy,null);
});

test('SIMULATED optional adapter sees only visible packet, explicit refusal differs from missing',()=>{
  const registry={...armRegistry,A2:{slot:'B',version:'test',allowAbstention:true}};
  const x=simulatedInput();
  x.arms[1]=runAdapter('A2',p=>{
    assert(!('ref' in p||'tags' in p||'family' in p));
    return {abstain:true};
  },registry);
  const r=evaluate(x,config,undefined,registry).report.arms.A2;
  assert.equal(r.classification.modelAbstention.count,12);
  assert.equal(r.classification.missing.count,0);
  assert.equal(r.units.pickup.numericCoverage.percent,0);
});

test('SIMULATED end-to-end receipt replay, private inputs excluded, stable checksums and flat CSV',t=>{
  const root=temp(t);
  const refs=dirname(rehearse(root));
  const files=join(root,'returns');
  mkdirSync(join(files,'A0'),{recursive:true});
  const response=simulatedInput().arms[0].outputs[0].response;
  response.rationale='PRIVATE_CONTENT';
  writeFileSync(join(files,'A0','p1.json'),JSON.stringify(response));
  writeFileSync(join(files,'A0','p2.json'),'malformed');
  const partial=evaluate(returns(files),config,refs).report;
  assert.equal(partial.arms.A0.classification.invalid.count,1);
  assert.equal(partial.arms.A0.classification.missing.count,10);
  assert(!JSON.stringify(partial).includes('PRIVATE_CONTENT'));
  const run=()=>writeReport(root,simulatedInput(),config);
  const a=run(),b=run();
  const read=(dir,file)=>readFileSync(join(dir,file),'utf8');
  assert.equal(read(a,'manifest.json'),read(b,'manifest.json'));
  for(const [file,digest] of Object.entries(JSON.parse(read(a,'manifest.json')).checksums)){
    assert.equal(hash(read(a,file)),digest);
    assert.match(read(a,file),/SIMULATED — NOT INDEPENDENT HUMAN EVIDENCE/);
    assert.doesNotMatch(read(a,file),/\[object Object\]|Four pickups accepted|rationale/);
  }
  assert.match(read(a,'families.csv'),/pickup.numericCoverage/);
  assert.match(csv([{x:' =SUM(A1)'}],'test'),/"' =SUM/);
});
