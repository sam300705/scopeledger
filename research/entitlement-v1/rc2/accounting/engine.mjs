import {requireThat as check, safe, utc, order, policy, validate, protect, canonical} from './domain.mjs';

// Two min-heaps of bucket references. Zero-capacity entries are removed lazily.
function push(heap,x,less){
  let i=heap.length;
  while(i){
    const parent=(i-1)>>1;
    if(!less(x,heap[parent])) break;
    heap[i]=heap[parent];
    i=parent;
  }
  heap[i]=x;
}
function pop(heap,less){
  const x=heap.pop();
  if(!heap.length) return;
  let i=0;
  while(2*i+1<heap.length){
    let j=2*i+1;
    if(j+1<heap.length && less(heap[j+1],heap[j])) j++;
    if(!less(heap[j],x)) break;
    heap[i]=heap[j];
    i=j;
  }
  heap[i]=x;
}
const fifo=(a,b)=>a.rank<b.rank;
const fefo=(a,b)=>a.end===b.end ? fifo(a,b) : a.end<b.end;
const empty=()=>({G:0,A:0,H:0,C:0,X:0});
function invariant(t) {
  check([t.G,t.A,t.H,t.C,t.X,t.G+t.X].every(n=>safe(n)&&n>=0) &&
    t.G===t.A+t.H+t.C,'BALANCE');
}
function init(){
  return {buckets:new Map(),positions:new Map(),totals:empty(),due:[],ready:[],
    steps:[],ids:new Map(),keys:new Set(),last:null};
}
function run(p,s,items,T){
  const {buckets,positions,totals,due,ready,steps}=s;
  const less=p.order==='fifo'?fifo:fefo;
  function queue(b){
    if(!b.queued && b.A>0 && !b.closed && p.order!=='explicit'){
      push(ready,b,less);
      b.queued=true;
    }
  }
  function move(b,a,h=0,c=0,x=0){
    for(const t of [b,totals]){
      t.A+=a; t.H+=h; t.C+=c; t.X+=x;
      t.G+=a+h+c;
      invariant(t);
    }
    check(b.principal===b.G+b.X+b.out,'BUCKET');
    queue(b);
  }
  function open(id,n,start,end,origin,carry){
    const b={id,original:n,principal:n,start,end,source:origin.source,revision:origin.revision,
      carry,out:0,closed:false,rank:buckets.size,queued:false,...empty()};
    buckets.set(id,b);
    push(due,b,fefo);
    move(b,n);
  }
  function expire(at){
    while(due.length && due[0].end<=at){
      const b=due[0];
      pop(due,fefo);
      check(!b.H || p.cross!=='block','CROSSING');
      b.closed=true;
      const carried=Math.min(b.A,b.carry?.cap??0);
      const lost=b.A-carried;
      b.out=carried;
      move(b,-b.A,0,0,lost);
      if(carried) open('~'+b.id,carried,b.end,b.carry.end,b,null);
      steps.push({kind:'expiry',at:b.end,id:b.id,carried,lost,...totals});
    }
  }
  for(const e of items){
    validate(p,e);
    const prev=s.ids.get(e.id);
    if(prev){
      check(canonical(prev)===canonical(e),'IDENTITY');
      continue;
    }
    check(!s.keys.has(e.key),'IDENTITY');
    check(!s.last || order(s.last,e)<0,'ORDER');
    check(e.at<=T,'CUTOFF');
    s.ids.set(e.id,e); s.keys.add(e.key); s.last=e;
    expire(e.at);
    const lots=[];
    if(e.kind==='grant') open(e.id,e.n,e.at,e.end,e,e.carry);
    else if(e.kind==='amend'){
      const b=buckets.get(e.target);
      check(b && !b.closed,'TARGET');
      b.principal+=e.n;
      move(b,e.n);
    } else if(e.kind==='reserve'||e.kind==='consume'){
      let left=e.n;
      const selected=e.grants?.map(id=>{
        const b=buckets.get(id);
        check(b && !b.closed,'ALLOCATION');
        return b;
      });
      let i=0;
      while(left>0){
        while(ready.length && !ready[0].A){
          ready[0].queued=false;
          pop(ready,less);
        }
        const b=selected?selected[i++]:ready[0];
        check(b,'CAPACITY');
        if(!b.A) continue;
        const q=Math.min(left,b.A);
        if(e.kind==='reserve') move(b,-q,q);
        else move(b,-q,0,q);
        lots.push({grant:b.id,n:q});
        left-=q;
      }
    } else {
      const parent=positions.get(e.target);
      const type=e.kind==='reverse'?'consume':e.kind==='undoConversion'?'convert':'reserve';
      check(parent && parent.kind===type,'TARGET');
      check(parent.owner===e.owner,'OWNER');
      let left=e.n;
      while(left>0){
        while(parent.parts[parent.cursor]?.n===0) parent.cursor++;
        const part=parent.parts[parent.cursor];
        check(part,'RESIDUAL');
        const q=Math.min(part.n,left);
        const b=buckets.get(part.grant);
        if(e.kind==='convert'){
          check(!b.closed || p.cross==='honor','CROSSING');
          move(b,0,-q,q);
        } else if(e.kind==='undoConversion'){
          check(!b.closed || p.cross==='honor','CROSSING');
          const original=positions.get(parent.target);
          const i=original.lookup.get(part.grant);
          original.parts[i].n+=q;
          original.cursor=Math.min(original.cursor,i);
          move(b,0,q,-q);
        } else {
          move(b,b.closed?0:q,e.kind==='release'?-q:0,e.kind==='reverse'?-q:0,b.closed?q:0);
        }
        lots.push({grant:b.id,n:q});
        part.n-=q;
        if(!part.n) parent.cursor++;
        left-=q;
      }
    }
    if(['reserve','consume','convert'].includes(e.kind)){
      positions.set(e.id,{kind:e.kind,owner:e.owner,target:e.target??null,cursor:0,
        parts:lots.map(x=>({...x})),lookup:new Map(lots.map((x,i)=>[x.grant,i]))});
    }
    steps.push({id:e.id,at:e.at,kind:e.kind,n:e.n,target:e.target??null,lots,...totals});
  }
  check(buckets.size,'EMPTY');
  expire(T);
  return s;
}

function result(s){
  return {ok:true,totals:{...s.totals},steps:s.steps,
    buckets:Array.from(s.buckets.values(),({rank,queued,carry,...b})=>b),
    positions:Array.from(s.positions,([id,{kind,owner,target,parts}])=>({id,kind,owner,target,parts}))};
}
function sorted(items){
  check(Array.isArray(items) && items.every(e=>e && utc(e.at) && safe(e.seq)));
  return items.toSorted(order);
}
export function allocate(p,items,T){
  return protect(()=>{
    policy(p); check(utc(T));
    return result(run(p,init(),sorted(items),T));
  });
}

// A handle names a private immutable generation. Publishing is the last operation.
const cache=new WeakMap();
export function checkpoint(p,items,T,beforePublish=()=>{}){
  return protect(()=>{
    policy(p); check(utc(T));
    const prefix=structuredClone(sorted(items));
    const state=run(p,init(),prefix,T);
    const token=Object.freeze({version:p.version,revision:p.revision,T});
    const signature=canonical(p);
    beforePublish();
    cache.set(token,{prefix,state,signature});
    return {ok:true,token};
  });
}
function base(p,T,token){
  policy(p);
  const entry=cache.get(token);
  check(entry && utc(T) && T>=token.T && entry.signature===canonical(p),'STALE');
  return entry;
}
function extend(p,suffix,T,token,state){
  check(!suffix.length || suffix[0].at>token.T,'STALE');
  // Input events stay private and read-only. Copy mutable indexes, graph and public steps.
  const {ids,keys,steps,last,...graph}=state;
  const next={...structuredClone(graph),ids:new Map(ids),keys:new Set(keys),last,
    steps:steps.map(e=>e.lots?{...e,lots:e.lots.map(l=>({...l}))}:{...e})};
  return result(run(p,next,suffix,T));
}
// Trusted append stream only. For replaceable evidence use resume.
export function incremental(p,token,append,T){
  return protect(()=>extend(p,sorted(append),T,token,base(p,T,token).state));
}
export function resume(p,token,items,T){
  return protect(()=>{
    const {prefix,state}=base(p,T,token);
    const rows=sorted(items);
    check(rows.length>=prefix.length && prefix.every((e,i)=>canonical(e)===canonical(rows[i])),'STALE');
    return extend(p,rows.slice(prefix.length),T,token,state);
  });
}
