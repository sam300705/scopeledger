import {policy,utc,requireThat as check,protect,keys,id} from './domain.mjs';
import {allocate} from './engine.mjs';

export function reconstruct(p,rows,q){
  return protect(()=>{
    policy(p);
    keys(q,['T','K','review']);
    const {T,K,review:r}=q;
    check(utc(T)&&utc(K)&&Array.isArray(rows));
    check(r && r.T===T && r.K===K && r.complete===true && r.permitted===true &&
      r.ledger===p.ledger && r.revision===p.revision && utc(r.recorded) && r.recorded<=K &&
      Array.isArray(r.sources),'REVIEW');
    const allowed=new Set(r.sources.map(x=>{
      check(x && id(x.source) && id(x.revision),'REVIEW');
      return x.source+':'+x.revision;
    }));
    const visible=rows.filter(e=>{
      check(e && utc(e.known));
      if(e.known>K) return false;
      check(utc(e.at));
      if(e.at>T) return false;
      check(id(e.source)&&id(e.revision)&&allowed.has(e.source+':'+e.revision),'REVIEW');
      return true;
    });
    return allocate(p,visible,T);
  });
}
export function explain(p,rows,...queries){
  const blocked={status:'blocked'};
  if(![1,2].includes(queries.length)) return blocked;
  const projections=queries.map(q=>reconstruct(p,rows,q));
  if(projections.some(x=>!x.ok)) return blocked;
  return {status:'reconciled',views:projections.map(({totals,buckets,positions,steps},i)=>{
    const {T,K}=queries[i];
    let previous={G:0,A:0,H:0,C:0,X:0};
    const edges=[];
    const timeline=steps.map(step=>{
      const before=previous;
      const {G,A,H,C,X}=step;
      previous={G,A,H,C,X};
      if(step.target) edges.push([step.target,step.id,step.kind]);
      if(step.carried) edges.push([step.id,'~'+step.id,'carry']);
      for(const lot of step.lots??[]) edges.push([lot.grant,step.id,'lot']);
      return {...step,before};
    });
    const {G,A,H,C,X}=totals;
    return {T,K,totals,buckets,positions,timeline,edges,unit:p.unit,currency:p.currency,
      summary:G+' active units reconcile to '+A+' available, '+H+' held and '+C+' consumed. '+X+' expired.'};
  })};
}
