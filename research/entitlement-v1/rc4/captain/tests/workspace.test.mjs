import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {workspace} from '../workspace.mjs';
import {early,late,record} from '../fixtures.mjs';
const scope={tenant:'t',project:'p',contract:'c'};
function suite(title,fn){
 test(title,()=>{
   const dir=mkdtempSync(tmpdir()+'/sl4-'),path=dir+'/journal.db',all=[];
   const a={scope,user:'u',allowed:true,roles:['read','edit','export'],epoch:1};
   const connect=(s=scope,read=()=>a)=>{const w=workspace(path,s,read);all.push(w);return w;};
   try{fn(connect(),a,connect,path);}finally{all.forEach(w=>w.close());rmSync(dir,{recursive:true});}
 });
}
const x=record('terms',['Ana may return prints.']);
const hidden=record('late',['Ana may not return prints.'],'txt',early,late);
suite('scope, cutoff and export permissions',(w,a,connect)=>{
 w.append(x,'first',0);
 const before=w.export(early,early);
 const result=w.search(early,early,'Can Ana return prints?');
 assert.equal(result.length,1);
 w.append(hidden,'second',1);
 assert.deepEqual(before,w.export(early,early));
 assert.deepEqual(result,w.search(early,early,'Can Ana return prints?'));
 assert.equal(w.inspect(late,late).conflicts.length,1);
 assert.ok(!JSON.stringify(w.export(late,late)).includes('Ana'));
 for(const k of Object.keys(scope))assert.throws(()=>connect({...scope,[k]:'foreign'}),/ACCESS/);
 a.roles=['read'];
 assert.ok(w.inspect(early,early));
 for(const call of [()=>w.version(),()=>w.history(),()=>w.append(x,'other',2),()=>w.export(early,early)])assert.throws(call,/ACCESS/);
 a.allowed=false;assert.throws(()=>w.search(early,early,'prints'),/ACCESS/);
});
suite('competing writes, retries, reopen and immutable log',(w,a,connect,path)=>{
 const b=connect();
 assert.throws(()=>w.append(x,'a',0,()=>{
   assert.equal(b.version(),0);
   assert.throws(()=>b.append(hidden,'b',0),/locked/);
   throw Error('interrupt');
 }),/interrupt/);
 assert.equal(connect().version(),0);
 assert.equal(w.append(x,'a',0),1);
 assert.equal(b.append(x,'a',0),1);
 assert.throws(()=>b.append(hidden,'a',1),/RETRY_CONFLICT/);
 assert.throws(()=>b.append(hidden,'b',0),/STALE/);
 assert.throws(()=>w.append(x,'c',1),/REVISION_CONFLICT/);
 b.append(hidden,'b',1);
 const rows=connect().history();assert.equal(rows[1].previous,rows[0].digest);
 const db=new DatabaseSync(path);
 try{
   assert.throws(()=>db.exec("UPDATE entry SET payload='bad'"),/immutable/);
   assert.throws(()=>db.exec('DELETE FROM entry'),/immutable/);
 }finally{db.close();}
});
suite('epoch and identity rechecked before commit and disclosure',(w,a,connect)=>{
 assert.throws(()=>w.append(x,'a',0,()=>a.epoch++),/ACCESS/);
 assert.equal(w.version(),0);
 w.append(x,'a',0);
 let count=0;
 const b=connect(scope,()=>({...a,user:++count>=3?'other':'u'}));
 assert.throws(()=>b.inspect(early,early),/ACCESS/);
});
suite('uncertain analysis remains provisional and unseen content is excluded',(w,a)=>{
 w.append(x,'base',0);
 w.append(record('dates',['Effective 03/04/2026.'],'txt',early,late),'ambiguous',1);
 const before=w.evidence(early,early);
 assert.equal(before.analyses.length,1);
 assert.ok(!JSON.stringify(before).includes('03/04/2026'));
 const after=w.evidence(late,late);
 assert.equal(after.status,'clarify');
 assert.ok(after.escalations.length>0);
 assert.equal(after.authority,false);
 assert.equal(after.analyses.length,2);
 a.allowed=false;
 assert.throws(()=>w.evidence(late,late),/ACCESS/);
});
