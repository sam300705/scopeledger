import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {open} from '../core/store.mjs';
const scope={tenant:'t',project:'p',contract:'c'},T='2026-03-01T00:00:00.000Z',K='2026-03-02T00:00:00.000Z';
const x={v:1,id:'g',revision:'r1',format:'txt',base64:'QQ=='};
function suite(name,fn){
 test(name,()=>{
  const path=mkdtempSync(tmpdir()+'/rc3-'),all=[];
  const access={...scope,allowed:true,editor:true,epoch:1};
  function connect(s=scope){const db=open(path+'/lab.db',s,()=>access);all.push(db);return db;}
  try{fn(connect(),connect,access);}finally{all.forEach(d=>d.close());rmSync(path,{recursive:true});}
 });
}
suite('atomic retry and recovery under competing connections',(a,connect)=>{
 const b=connect();
 assert.throws(()=>a.publish(x,T,T,0,()=>{
  assert.equal(b.status().version,0);
  assert.throws(()=>b.publish(x,T,T,0),/locked/);
  throw Error('interrupt');
 }),/interrupt/);
 assert.equal(connect().status().version,0);
 assert.equal(a.publish(x,T,T,0),1);
 assert.equal(b.publish(x,T,T,0),1);
 assert.throws(()=>b.publish({...x,base64:'Qg=='},T,T,1),/CONFLICT/);
 assert.throws(()=>b.publish({...x,id:'z'},T,T,0),/STALE/);
});
suite('queue blocks incomplete inventories and reset invalidates tokens',(a,connect)=>{
 a.publish({...x,base64:''},T,T,0);
 assert.deepEqual(a.status().pending,[{reason:'EMPTY'}]);
 assert.throws(()=>a.approve(T,K,'p',1),/INCOMPLETE/);
 a.publish(x,T,T,1);
 const t=a.approve(T,K,'p',2);
 assert.deepEqual(JSON.parse(JSON.stringify(a.export(T,K,'p',t))),connect().export(T,K,'p',t));
 a.reset(2);a.publish(x,T,T,3);
 assert.throws(()=>a.view(T,K,'p',t),/STALE/);
});
suite('cutoffs, policy, isolation and revocation',(a,connect,access)=>{
 a.publish(x,T,T,0);
 const t=a.approve(T,T,'p',1);
 a.publish({...x,id:'future'},T,K,1);
 assert.throws(()=>a.view(T,T,'p',t),/STALE/);
 const u=a.approve(T,T,'p',2);
 assert.throws(()=>a.view(T,K,'p',u),/STALE/);
 assert.throws(()=>a.view(T,T,'q',u),/STALE/);
 for(const field of Object.keys(scope))assert.throws(()=>connect({...scope,[field]:'other'}).status(),/ACCESS/);
 assert.deepEqual(a.search(T,T,'p',u,q=>q.passages.map(p=>p.id),'a'),['g']);
 assert.throws(()=>a.view(T,T,'p',u,()=>access.epoch++),/ACCESS/);
 access.editor=false;
 assert.throws(()=>a.reset(2),/ACCESS/);
 access.allowed=false;
 assert.throws(()=>a.export(T,T,'p',u),/ACCESS/);
});
