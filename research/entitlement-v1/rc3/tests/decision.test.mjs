import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,terms,config,scope,start,input} from '../lab/examples.mjs';
import {binding,decide} from '../core/decision.mjs';
import {open} from '../core/store.mjs';
for(const format of ['txt','pdf','docx'])test(format+' reviewed rounds to verified lots',()=>{
 const r=sample(terms,[],format);
 assert.deepEqual(r.ledger.totals,{G:8,A:3,H:2,C:3,X:0});
 assert.equal(r.decision.amounts.excessForReview,2);
 assert.equal(r.ledger.steps.at(-1).lots[0].grant,'g');
});
const amendment=[['supp',['Supplements terms.','Deny R consume 3 rounds.']]];
test('late contradiction preserves both citations and blocks quantities',()=>{
 const result=sample(terms,amendment);
 assert.equal(result.plan.conflicts[0].length,2);
 assert.equal(result.decision.outcome,'clarify');
 assert.ok(!result.ledger&&!result.decision.amounts);
 const early=sample(terms,amendment,'txt',{...config,K:'2026-03-17T00:00:00.000Z'});
 assert.deepEqual(early,sample(terms,[],'txt',{...config,K:'2026-03-17T00:00:00.000Z'}));
});
for(const [name,lines,add,cfg] of [
 ['unknown language',[...terms,'terms modified']],
 ['cycle',['Supplements supp.',...terms],amendment],
 ['missing parent',terms,[['s',['Supplements lost.']]]],
 ['absent permission',terms.filter(t=>!t.startsWith('Allow R consume'))],
 ['overdraw',terms.map(t=>t.replace('grant 8','grant 4'))],
 ['wrong ledger',terms,[],{...config,policy:{...config.policy,ledger:'other'}}],
 ['unknown allocation',terms,[],{...config,policy:{...config.policy,order:'unspecified'}}],
 ['tie',terms.map(t=>t.replace('03-04','03-03'))]
])test(name+' withholds balances',()=>{
 const r=sample(lines,add,'txt',cfg);
 assert.ok(!r.ledger&&!r.decision.steps&&!r.decision.amounts);
});
test('a review is required and cannot cross policy bindings',()=>{
 const db=open(':memory:',scope,()=>({...scope,epoch:1,allowed:true,editor:true}));
 try{
  db.publish(input(),start,start,0);
  assert.equal(decide(db,config,'guessed',1).decision.outcome,'blocked');
  const token=db.approve(config.T,config.K,binding(config),1);
  const altered={...config,policy:{...config.policy,order:'fefo'}};
  assert.equal(decide(db,altered,token,1).decision.outcome,'blocked');
  assert.equal(decide(db,config,token,1).decision.amounts.covered,1);
  assert.equal(decide(db,config,token,9).decision.amounts.covered,3);
 }finally{db.close();}
});
test('oversized review cannot produce a partial balance',()=>{
 const r=sample([...terms,...Array(500).fill('Allow R consume 3 rounds.')]);
 assert.deepEqual(r,{decision:{outcome:'blocked'}});
});
