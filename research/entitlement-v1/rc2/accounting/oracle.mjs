import {policy,validate,canonical,utc,protect,requireThat as check} from './domain.mjs';

// For well-shaped public test inputs. Rebuild from principal and surviving claims.
export function oracle(p,items,T){
  return protect(()=>{
    policy(p); check(utc(T));
    const buckets=[], positions=[], steps=[], carry=new Map(), seen=new Map(), keys=new Set();
    const bucket=id=>buckets.find(x=>x.id===id);
    const position=id=>positions.find(x=>x.id===id);
    const earlier=(x,y)=>x.end<y.end?-1:x.end>y.end?1:0;
    function add(id,n,start,end,{source,revision}){
      buckets.push({id,original:n,principal:n,start,end,source,revision,out:0,closed:false});
    }
    function record(step){
      const sums={G:0,A:0,H:0,C:0,X:0};
      for(const b of buckets){
        b.H=b.C=0;
        for(const pos of positions){
          for(const lot of pos.parts) if(lot.grant===b.id)
            b[pos.kind==='reserve'?'H':'C']+=lot.n;
        }
        const unused=b.principal-b.out-b.H-b.C;
        check(unused>=0,'BALANCE');
        b.X=b.closed?unused:0;
        b.A=b.closed?0:unused;
        b.G=b.principal-b.out-b.X;
        for(const k in sums) sums[k]+=b[k];
      }
      check(Number.isSafeInteger(sums.G+sums.X),'BALANCE');
      steps.push({...step,...sums});
      return sums;
    }
    let totals;
    function close(t){
      for(;;){
        const b=buckets.filter(b=>!b.closed && b.end<=t).sort(earlier)[0];
        if(!b) break;
        check(p.cross!=='block'||!b.H,'CROSSING');
        const rule=carry.get(b.id);
        b.closed=true;
        b.out=rule?Math.min(rule.cap,b.A):0;
        if(b.out) add('~'+b.id,b.out,b.end,rule.end,b);
        totals=record({kind:'expiry',id:b.id,at:b.end,lost:b.A-b.out,carried:b.out});
      }
    }
    let last;
    for(const e of items.toSorted((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.seq-b.seq)){
      validate(p,e);
      if(seen.has(e.id)){
        check(canonical(seen.get(e.id))===canonical(e),'IDENTITY');
        continue;
      }
      check(!keys.has(e.key),'IDENTITY');
      check(last?.at!==e.at||last.seq!==e.seq,'ORDER');
      check(e.at<=T,'CUTOFF');
      seen.set(e.id,e); keys.add(e.key); last=e;
      close(e.at);
      const {kind,id,n,at,owner}=e,target=e.target??null,lots=[];
      if(kind==='grant'){
        add(id,n,at,e.end,e);
        carry.set(id,e.carry);
      }else if(kind==='amend'){
        const b=bucket(target);
        check(b&&!b.closed,'TARGET');
        b.principal+=n;
      }else{
        let left=n;
        if(kind==='reserve'||kind==='consume'){
          let candidates=buckets.filter(b=>!b.closed);
          if(p.order==='fefo') candidates.sort(earlier);
          if(e.grants){
            candidates=e.grants.map(bucket);
            check(candidates.every(b=>b&&!b.closed),'ALLOCATION');
          }
          for(const b of candidates){
            const take=Math.min(left,b.A);
            if(take) lots.push({grant:b.id,n:take});
            left-=take;
          }
          check(!left,'CAPACITY');
        }else{
          const parent=position(target);
          check(parent && parent.kind===({reverse:'consume',convert:'reserve',release:'reserve',
            undoConversion:'convert'})[kind],'TARGET');
          check(parent.owner===owner,'OWNER');
          for(const part of parent.parts){
            if(!left||!part.n) continue;
            const grant=part.grant,take=Math.min(left,part.n);
            if(['convert','undoConversion'].includes(kind))
              check(!bucket(grant).closed||p.cross==='honor','CROSSING');
            if(kind==='undoConversion')
              position(parent.target).parts.find(x=>x.grant===grant).n+=take;
            lots.push({grant,n:take});
            part.n-=take;
            left-=take;
          }
          check(!left,'RESIDUAL');
        }
        if(['reserve','consume','convert'].includes(kind))
          positions.push({id,kind,owner,target,parts:lots.map(x=>({...x}))});
      }
      totals=record({id,at,kind,n,target,lots});
    }
    check(buckets.length,'EMPTY');
    close(T);
    return {ok:true,buckets,positions,steps,totals};
  });
}
