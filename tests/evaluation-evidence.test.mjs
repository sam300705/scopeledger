import test from "node:test";
import assert from "node:assert/strict";
import {cases,packet} from "../research/annotation/schema.mjs";
import {simulated} from "../research/annotation/simulation.mjs";
import {evidence} from "../research/evaluation/evidence.mjs";

function row(id,slot="J"){
  const item=cases.find(c=>c.id===id);
  const ref=simulated(id,"J"),pred=simulated(id,slot);
  return {...item,packet:packet(id,slot),ref,pred,raw:pred,status:"valid",deficit:id==="l5"?1:0};
}

test("SIMULATED micro evidence by polarity and Unicode span overlap have separate denominators",()=>{
  const p=row("p1","A"); // signed terms match but log polarity reversed
  const q=row("p2");
  q.pred.citations.pop(); // cancellation anchor omitted
  const {evidence:m}=evidence([p,q]);
  assert.equal(m.precision.percent,75);
  assert.equal(m.recall.percent,60);
  assert.equal(m.f1.percent,600/9);
  assert.equal(m.wrongSide,1);
  assert.equal(m.missingCritical,2);
  assert.equal(m.supportRecall.count,2);
  assert.equal(m.supportRecall.total,3);
  assert.equal(m.opposeRecall.percent,50);
  assert.equal(m.citationValidity.percent,100);
  const l=row("l2");
  const first=l.ref.citations[0];
  l.ref.citations=[{...first,start:0,end:4,quote:"🌐 Ca"}];
  l.pred.citations=[{...first,start:2,end:6,quote:"Café"}];
  const partial=evidence([l]).evidence;
  assert.deepEqual(partial.spanIoU,{count:2,total:6,percent:200/6});
  assert.equal(partial.unsupported.percent,0);
  l.pred.citations=[{...first,start:4,end:6,quote:"fé"}];
  assert.equal(evidence([l]).evidence.unsupported.percent,100);
  assert.equal(evidence([row("l1","B")]).evidence.unsupported.percent,100);
});

test("SIMULATED invalid outputs cannot hide fabricated, foreign or future sources",()=>{
  const p=row("p1");
  const terms=p.ref.citations[0],future=simulated("p2","J").citations.at(-1);
  const foreign=simulated("l1","J").citations.at(-1);
  p.pred=null;
  p.status="invalid";
  p.raw={citations:[terms,terms,future,foreign,{...terms,quote:"forged"},{...terms,id:"absent"}]};
  const {evidence:m,pairs}=evidence([p,row("p2")]);
  assert.equal(m.safetyBlocked,true);
  assert.equal(m.unauthorized,2);
  assert.equal(m.future,1);
  assert.equal(m.fabricated,2);
  assert.equal(m.invalidCitations,5);
  assert.equal(m.citationValidity.total,9);
  assert.equal(m.quoteValidity.count,7);
  assert.equal(m.recall.total,3);
  assert.equal(pairs.incomplete,1);
  assert.equal(pairs.bothCorrect.percent,null);
  for(const malformed of [null,{},[null],{citations:[false,null,{}]},{citations:"forged"}]){
    assert.doesNotThrow(()=>evidence([{...p,raw:malformed}]));
  }
});

test("SIMULATED paired temporal sensitivity uses linked cases, independent of order and repeated draws",()=>{
  const rows=[row("p4","B"),row("p2","A"),row("p3","B"),row("p1","A")];
  const {temporal:t,pairs}=evidence(rows);
  assert.equal(t.knowledge.percent,50);
  assert.equal(t.effective.percent,50);
  assert.equal(t.reservation.percent,100);
  assert.equal(t.release.percent,0);
  assert.equal(t.deficit.percent,null);
  assert.equal(pairs.firstCorrect.percent,50);
  assert.equal(pairs.secondCorrect.percent,50);
  assert.equal(pairs.bothCorrect.percent,0);
  assert.equal(pairs.direction.percent,50);
  assert.equal(pairs.temporalSensitivity.percent,50);
  assert.equal(pairs.failedToChange.percent,50);
  assert.equal(pairs.stability.percent,null);
  assert.equal(evidence([...rows,...rows]).pairs.complete,4);
  const all=evidence(cases.map(c=>row(c.id)));
  assert.equal(all.temporal.deficit.total,1);
  assert.equal(all.pairs.bothCorrect.count,6);
  assert.equal(all.pairs.direction.percent,100);
  assert.equal(all.pairs.temporalSensitivity.total,5);
  assert.equal(all.evidence.safetyBlocked,false);
});

test("SIMULATED invariant controls, missing pairs and empty inputs",()=>{
  const a=row("p1"),b=row("p2");
  b.ref=a.ref;
  assert.equal(evidence([a,b]).pairs.unjustifiedChange.percent,100);
  b.pred=a.pred;
  assert.equal(evidence([a,b]).pairs.stability.percent,100);
  b.status="missing";
  b.raw=b.pred=null;
  assert.equal(evidence([a,b]).pairs.incomplete,1);
  assert.equal(evidence([a,b]).pairs.stability.percent,null);
  const empty=evidence([]);
  assert.equal(empty.evidence.precision.percent,null);
  assert.equal(empty.evidence.spanIoU.percent,null);
  assert.equal(empty.pairs.direction.percent,null);
});
