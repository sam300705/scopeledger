import assert from 'node:assert/strict';
import {config as p,event,at} from './samples.mjs';
import {checkpoint,allocate,resume,incremental,reconstruct} from './index.mjs';
import {oracle} from './oracle.mjs';
import {sandbox} from './storage.mjs';
function measure(n,label,fn){
  fn();
  const times=[],memory=[];
  for(let i=0;i<3;i++){
    global.gc();
    const before=process.memoryUsage().heapUsed;
    const t=performance.now();
    const result=fn();
    times.push(performance.now()-t);
    memory.push((process.memoryUsage().heapUsed-before)/1048576);
    assert.equal(result.totals.G,3);
  }
  times.sort((a,b)=>a-b);
  console.log(n,label,...[...times,Math.max(...memory)].map(x=>x.toFixed(2)));
}
console.log(process.version,process.platform,process.arch,'min median max ms, largest heap delta MiB');
function bench(n){
  const k=n*0.9,T=at(2);
  const rows=Array.from({length:n},(_,i)=>i===0?event(0,'grant',2):
    event(i,'amend',i%2?1:-1,{at:at(i<k?1:2),target:'e0',source:'s0'}));
  const q={T,K:T,review:{T,K:T,ledger:p.ledger,revision:p.revision,complete:true,
    permitted:true,recorded:T,sources:[{source:'s0',revision:'r1'}]}};
  const {token}=checkpoint(p,rows.slice(0,k),at(1));
  const tail=rows.slice(k);
  measure(n,'full',()=>allocate(p,rows,T));
  measure(n,'incremental',()=>incremental(p,token,tail,T));
  measure(n,'verified',()=>resume(p,token,rows,T));
  measure(n,'history',()=>reconstruct(p,rows,q));
  measure(n,'oracle',()=>oracle(p,rows,T));
}
for(const n of [100,1000,10000,100000,250000]) bench(n);
sandbox(p,connect=>{
  const a=connect(),b=connect(),times=[];
  a.append('g',0,[event(1,'grant',1)]);
  a.append('a',1,[event(2,'reserve',1)],stage=>{
    if(stage!=='during') return;
    const batch=[event(3,'reserve',1)];
    for(let i=0;i<100;i++){
      const t=performance.now();
      assert.throws(()=>b.append('b',1,batch),/locked/);
      times.push(performance.now()-t);
    }
  });
  times.sort((x,y)=>x-y);
  console.log('100 busy attempts median p95 max ms',times[49],times[94],times[99]);
});
