import test from 'node:test';
import assert from 'node:assert/strict';
import {allocate,checkpoint,incremental,resume} from '../../rc2/accounting/index.mjs';
import {config,start} from '../lab/examples.mjs';
import {ingest} from '../core/intake.mjs';
import {retrieve} from '../retrieval/index.mjs';
test('1000 seeded histories, shuffled input, competing suffix and stale prefix',()=>{
 let seed=330510;
 const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 1+Math.floor(seed*n/4294967296);};
 const p=config.policy;
 const row=(seq,kind,n,extra)=>({id:'e'+seq,key:'e'+seq,kind,n,seq,source:'terms',revision:'r1',ledger:'editing',
   unit:'round',currency:null,at:new Date(Date.parse(start)+seq*1000).toISOString(),known:start,...extra});
 for(let i=0;i<1000;i++){
   const n=next(100000),r=next(n),u=next(r);
   const rows=[row(1,'grant',n,{end:config.scope.endExclusive,carry:null}),row(2,'reserve',r,{owner:'R',grants:null}),
    row(3,'convert',u,{owner:'R',target:'e2'})];
   const expected=allocate(p,rows,config.T);
   assert.deepEqual(expected.totals,{G:n,A:n-r,H:r-u,C:u,X:0});
   const snap=checkpoint(p,rows.slice(0,2),rows[1].at);
   assert.deepEqual(allocate(p,rows.toReversed(),config.T),expected);
   assert.deepEqual(resume(p,snap.token,rows,config.T),expected);
   assert.deepEqual(incremental(p,snap.token,rows.slice(2),config.T),expected);
   assert.equal(incremental(p,snap.token,[{...rows[2],n:r+1}],config.T).ok,false);
   rows[0].n++;
   assert.equal(resume(p,snap.token,rows,config.T).reason,'STALE');
 }
});
test('transport budgets and malformed output fail closed',()=>{
 let called=false;
 assert.equal(ingest({base64:'a'.repeat(8388609)},()=>{called=true;}).reason,'LIMIT');
 assert.equal(called,false);
 const passage={id:'a',revision:'r',startByte:0,endByte:1048577,text:'x'.repeat(1048577)};
 assert.throws(()=>retrieve({passages:[passage],query:'x',k:1}),TypeError);
});
