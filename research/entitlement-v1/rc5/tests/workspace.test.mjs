import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {workspace} from '../core/workspace.mjs';
import {scope,policy,example,day,source} from '../core/examples.mjs';
import {validate} from '../core/graph.mjs';
function suite(name,fn){
 test(name,async()=>{
  const dir=mkdtempSync(tmpdir()+'/sl5-'),all=[];
  const a={scope,user:'Ada',epoch:1,roles:['read','audit','edit','export','review'],allowed:true};
  const connect=()=>{const w=workspace(dir+'/local.sqlite',scope,()=>a);all.push(w);return w;};
  try{await fn(connect(),a,connect);}finally{all.forEach(w=>w.close());rmSync(dir,{recursive:true});}
 });
}
suite('verified snapshot, trails, cutoff, source integrity and isolation',(w,a,connect)=>{
 example().forEach((x,i)=>w.publish(x,i));
 const p={...policy,K:day(10)};
 const t=w.approve(p,4);
 const result=w.ask(p,t,'What did Studio consume?',4);
 assert.equal(result.answer.amounts.available,3);assert.ok(result.paths.length);
 assert.ok(!JSON.stringify(result).includes('Mira'));
 const {graph,docs}=result;
 assert.ok(graph.nodes.length&&graph.edges.length);
 for(const edit of [x=>x.authority=true,x=>x.edges[0].from='bogus',x=>x.nodes[0].citations[0].quote='wrong',x=>x.nodes.push(x.nodes[0])]){
  const copy=structuredClone(graph);edit(copy);assert.throws(()=>validate(copy,docs));
 }
 assert.throws(()=>w.ask(policy,t,'terms',4),/STALE/);
 assert.equal(connect().audit().length,5);
 assert.ok(!JSON.stringify(w.export(p,t)).includes('grant'));
 a.roles=['read'];
 for(const f of [()=>w.audit(),()=>w.export(p,t),()=>w.approve(p,4),()=>w.status()])assert.throws(f,/ACCESS/);
 a.scope={...scope,project:'other'};
 assert.throws(()=>w.ask(p,t,'terms',4),/ACCESS/);
});
suite('competing writer, retry, interrupted publish and dispute',(w,a,connect)=>{
 const b=connect(),x=example()[0];
 assert.throws(()=>w.publish(x,0,()=>{
   assert.equal(b.status().version,0);
   assert.throws(()=>b.publish(x,0),/locked/);
   throw Error('interrupt');
 }),/interrupt/);
 assert.equal(w.audit().length,0);
 assert.equal(w.publish(x,0),1);
 assert.equal(b.publish(x,0),1);
 const t=w.approve(policy,1);
 const dispute=source('issue',['Dispute: charge'],5);
 assert.throws(()=>b.publish(dispute,0),/STALE/);
 b.publish(dispute,1);
 assert.throws(()=>w.ask(policy,t,'charge',1),/STALE/);
 const fresh=w.approve(policy,2);
 assert.equal(w.ask(policy,fresh,'charge',1).answer.reason,'DISPUTE');
});
suite('background work rechecks epoch before publication',async(w,a)=>{
 const task=w.background(example()[0],0);a.epoch++;
 await assert.rejects(task,/ACCESS/);
 assert.equal(w.status().version,0);
 assert.equal(await w.background(example()[0],0),1);
 assert.throws(()=>w.publish(example()[1],1,()=>a.epoch++),/ACCESS/);
 assert.equal(w.status().version,1);
});
