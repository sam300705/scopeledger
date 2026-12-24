import {act,day} from './fixtures.mjs';

export const SEED = 0x51ed2026;
export function generate(index) {
  let seed=(SEED+index)>>>0;
  function pick(n) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed/2**32*n);
  }
  const rows=[];
  function add(action,n,target) {
    const id=rows.length+1;
    const e=act(id,action,n,target);
    e.recordedAt=day(1+pick(10));
    rows.push(e);
    return id;
  }
  const mode=index%10;
  const blocks=1+pick(5);
  for(let b=0;b<blocks;b++){
    const n=3+pick(60), q=1+pick(n-2);
    add('grant',n);
    switch(pick(5)){
      case 0: {
        const h=add('reserve',n);
        add('convert',q,h);
        add('release',1,h);
        add('convert',n-q-1,h);
        break;
      }
      case 1: {
        const d=add('consume',n);
        add('reverse',q,d);
        add('reverse',1,d);
        add('reserve',q);
        break;
      }
      case 2:
        add('amend',q);
        add('consume',n);
        add('amend',-q);
        break;
      case 3: {
        const h=add('reserve',q);
        const other=add('reserve',n-q);
        add('release',1,other);
        add('convert',q,h);
        break;
      }
      default:
        add('consume',q);
        add('reserve',n-q);
    }
  }
  if(index%200===0) {
    add('grant',100);
    const h=add('reserve',100);
    for(let i=0;i<100;i++) add(i%2?'convert':'release',1,h);
  }
  switch(mode) {
    case 1: add('grant',Number.MAX_SAFE_INTEGER); break;
    case 2: rows.at(-1).sequence=rows.at(-2).sequence; break;
    case 3: {
      add('grant',4);
      const h=add('reserve',2);
      add('release',1,h);
      add('convert',2,h);
      break;
    }
    case 4: add('consume',10000); break;
    case 5: {
      const sum=rows.reduce((s,e)=>s+(['grant','amend'].includes(e.action)?e.units:0),0);
      add('grant',Number.MAX_SAFE_INTEGER-sum);
      break;
    }
  }
  for(let i=rows.length-1;i>0;i--){
    const j=pick(i+1);
    [rows[i],rows[j]]=[rows[j],rows[i]];
  }
  return rows;
}

// Greedy single-row deletion; callers must preserve the discrepancy predicate.
export function minimize(rows, fails) {
  let current=rows;
  for(let i=0;i<current.length;){
    const less=current.filter((_,j)=>i!==j);
    if(fails(less)){current=less;i=0;} else i++;
  }
  return current;
}
