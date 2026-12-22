import assert from 'node:assert/strict';
import {quantities} from '../evaluation/metrics.mjs';
import {codes,definitive} from './variants.mjs';
import {inspect,rate,check} from './check.mjs';

export function score(item,p,ref,code){
  const out=item.arms[code],accepted=!out.reason;
  check(p,item.input,ref.citations);
  check(p,item.input,out.citations);
  const hits=code==='A3'?item.first:item.second;
  assert(out.citations.every(c=>hits.slice(0,6).some(x=>x.id===c.id)));
  const pred=accepted?{label:out.raw,covered:out.covered??null,excess:out.excess??null}:null;
  if(pred){
    assert(out.citations.length&&out.manual);
    if(pred.covered!==null){
      assert([pred.covered,pred.excess].every(n=>Number.isSafeInteger(n)&&n>=0));
      assert.equal(pred.covered+pred.excess,p.demand);
      assert.equal(pred.label,pred.covered===0?'OUT_OF_SCOPE':pred.excess===0?'IN_SCOPE':'PARTIALLY_IN_SCOPE');
    }else assert(pred.excess===null&&(!definitive(pred.label)||p.demand===null));
  }
  const cited=accepted?out.citations:[];
  return {id:item.id,unit:p.unit,ref,pred,status:accepted?'valid':'abstained',
    reason:out.reason,correct:pred?.label===ref.label,
    signed:inspect(ref.citations,cited,hits),citations:cited};
}
export function summarize(rows){
  const count=fn=>rows.filter(fn).length;
  const sum=k=>rows.reduce((n,r)=>n+r.signed[k],0);
  const accepted=count(r=>r.pred),correct=count(r=>r.correct);
  const expected=sum('expected'),emitted=sum('emitted');
  const measures=Object.fromEntries(['unsigned','correct','exact'].map(key=>{
    const hits=sum(key);
    return [key==='correct'?'signed':key,{hits,precision:rate(hits,emitted),recall:rate(hits,expected)}];
  }));
  const units={};
  for(const unit of new Set(rows.map(r=>r.unit).filter(Boolean)))
    units[unit]=quantities(rows.filter(r=>r.unit===unit));
  return {scheduled:rows.length,accepted,coverage:rate(accepted,rows.length),correct,
    accuracy:rate(correct,accepted),scheduledAccuracy:rate(correct,rows.length),
    definitive:count(r=>definitive(r.pred?.label)),expected,emitted,...measures,
    contraryMisses:sum('contraryMisses'),units};
}
export function compare(items,inputs){
  const scores=Object.fromEntries(codes.map(code=>{
    const rows=items.map(item=>{
      const {p,ref,family}=inputs.find(x=>x.id===item.id);
      return {...score(item,p,ref,code),family};
    });
    const families=Object.fromEntries([...new Set(rows.map(r=>r.family))].map(f=>[f,summarize(rows.filter(r=>r.family===f))]));
    return [code,{total:summarize(rows),families,rows}];
  }));
  const baseline=scores.A11;
  for(const s of Object.values(scores)){
    s.lost=s.rows.filter((r,i)=>!r.pred&&baseline.rows[i].pred).map(r=>r.id);
    s.lostCorrect=s.rows.filter((r,i)=>!r.correct&&baseline.rows[i].correct).map(r=>r.id);
    s.deltaAgainstA11=Object.fromEntries(Object.entries(s.families).map(([family,r])=>{
      const b=baseline.families[family];
      return [family,{accepted:r.accepted-b.accepted,correct:r.correct-b.correct,
        signedHits:r.signed.hits-b.signed.hits,contraryMisses:r.contraryMisses-b.contraryMisses}];
    }));
  }
  return scores;
}
