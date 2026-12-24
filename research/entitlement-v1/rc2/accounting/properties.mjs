import assert from 'node:assert/strict';
import {isDeepStrictEqual as equal} from 'node:util';
import {allocate,checkpoint,resume} from './engine.mjs';
import {oracle} from './oracle.mjs';
import {config,event,at} from './samples.mjs';
const seed=0x5c0201;
let state=seed;
function pick(n){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return Math.floor(state*n/2**32);
}
const counts={seed,accepted:0,rejected:0,steps:0,checkpoints:0,schedules:0};
function compare(p,rows,T){
  const a=allocate(p,rows,T),b=oracle(p,rows,T);
  if(!equal(a,b)){
    let small=rows;
    for(const row of rows){
      const sub=small.filter(x=>x!==row);
      if(!equal(allocate(p,sub,T),oracle(p,sub,T))) small=sub;
    }
    console.error({state,p,T,small});
    assert.deepEqual(a,b);
  }
  if(a.ok){
    for(const {G,H,C,A,X} of a.steps){
      assert.ok([G,H,C,A,X].every(x=>Number.isSafeInteger(x)&&x>=0));
      assert.equal(BigInt(G),BigInt(A)+BigInt(H)+BigInt(C));
    }
    counts.steps+=a.steps.length;
  }
  return a;
}
for(let i=0;i<50000;i++){
  const order=['fifo','fefo','explicit'][pick(3)], capped=pick(2);
  const p={...config,order,expiry:capped?'capped':'expire',undo:true,
    cross:['honor','releaseOnly','block'][pick(3)]};
  const grants=order==='explicit'?(pick(2)?['e2','e1']:['e1','e2']):null;
  const x=5+pick(200),y=5+pick(200),n=Math.max(x,y)+1;
  const g=(id,size,end)=>event(id,'grant',size,{end:at(end),carry:capped?{cap:pick(25),end:at(30)}:null});
  let rows=[g(1,x,12+pick(10)),g(2,y,4+pick(7))];
  let T=at([2,10,15,30][pick(4)]);
  const op=(kind,q,target,t=2)=>rows.push(event(rows.length+1,kind,q,{at:at(t),
    ...(target?{target:'e'+target}:{grants})}));
  switch(i%10){
    case 0: case 1: case 2:
      op('reserve',n); op('release',1,3); op('convert',n-2,3);
      op('release',1,3); op('undoConversion',n-3,5); op('convert',1,3);
      if(i%10===1) op('undoConversion',2,5);
      if(i%10===2){T=at(23);op('release',1,3,23);op('convert',1,3,23);}
      break;
    case 3:
      op('consume',n);op('reverse',1,3);op('reverse',n-1,3);
      if(pick(2)) op('reverse',1,3);
      break;
    case 4:
      rows.push(event(3,'amend',pick(2)?-x:-x-1,{at:at(2),target:'e1'}));
      break;
    case 5:{
      const m=Number.MAX_SAFE_INTEGER;
      rows=[g(1,m-y,20),g(2,y+pick(2),7)];
      break;
    }
    case 6:{
      const winner=pick(2)?'a':'b';
      op('reserve',n); rows[2].owner=winner;
      op('reserve',n); rows[3].owner=winner==='a'?'b':'a';
      T=at(2); counts.schedules++;
      assert.ok(compare(p,rows.slice(0,3),T).ok);
      break;
    }
    case 7:
      op('reserve',n); op('release',1,3);
      if(pick(2)) rows[3].owner='wrong';
      else rows.push({...rows[2],n:pick(2)?n:n-1});
      break;
    case 8:
      op('reserve',n);
      for(let j=0;j<(i%1000===8?100:2);j++){
        op('convert',1,3);op('undoConversion',1,rows.length);
      }
      break;
    case 9:
      T=at(25);op('consume',1,null,25);
      if(grants) rows[2].grants=['~e1'];
  }
  const r=compare(p,pick(2)?rows:rows.toReversed(),T);
  counts[r.ok?'accepted':'rejected']++;
  if(i%17===0){
    const snapshot=checkpoint(p,rows.slice(0,2),at(1));
    if(snapshot.ok){
      assert.deepEqual(resume(p,snapshot.token,rows,T),r);
      counts.checkpoints++;
    }
  }
  if(!r.ok){
    for(let j=rows.length;j>0;j--){
      if(compare(p,rows.slice(0,j),rows[j-1].at).ok) break;
    }
  }
}
console.log(counts);
