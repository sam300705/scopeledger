import assert from "node:assert/strict";
import test from "node:test";
import {runInNewContext} from "node:vm";
import {browserSource,cases,labels,packet,validate} from "../research/annotation/schema.mjs";

function citation(p,index=0){
  const {id,text}=p.evidence[index];
  return {id,side:"support",start:0,end:[...text].length,quote:text};
}

function simulated(p){
  const {schema,id,slot,version,unit}=p;
  return {schema,id,slot,version,unit,revision:1,label:"INSUFFICIENT_EVIDENCE",covered:null,excess:null,
    confidence:"medium",completeness:"incomplete",work:"unclear",exception:"None documented",
    rationale:"SIMULATED missing register",question:"Where is the usage register?",next:"Verify manually",
    elapsedMs:1200,submittedAt:"2026-07-01T12:00:00.000Z",citations:[citation(p)]};
}

test("two public families have six controlled pairs and role-isolated, stable projections",()=>{
  assert.equal(cases.length,12);
  const pairs=new Set(cases.map(c=>c.pair));
  assert.equal(pairs.size,6);
  const ids=new Set();
  for(const {id,partition} of cases){
    assert.equal(partition,"public");
    for(const slot of ["A","B","J"]){
      const p=packet(id,slot);
      assert.deepEqual(p,packet(id,slot));
      ids.add(p.id);
      assert.equal([...p.request].slice(p.start,p.end).join(""),p.action);
      for(const e of p.evidence)assert.ok(e.effective<=p.T && e.recorded<=p.K);
      assert.deepEqual(p.evidence,packet(id,"A").evidence);
      for(const field of ["tags","pair","family","partition","label","key","expected"])
        assert.equal(Object.hasOwn(p,field),false);
    }
  }
  assert.equal(ids.size,36);
  for(const pair of pairs){
    const both=cases.filter(c=>c.pair===pair);
    assert.deepEqual(both.map(c=>c.variant),["a","b"]);
    const [a,b]=both.map(c=>packet(c.id,"A"));
    assert.equal(["T","K","request"].filter(k=>a[k]!==b[k]).length,1);
  }
  assert.equal(packet("l5","A").action,"Translate two German manual pages.");
  assert.equal(packet("l5","A").demand,2);
  assert.throws(()=>packet("../p1","A"));
  assert.throws(()=>packet("p1","C"));
});

test("SIMULATED spans use unnormalized half-open code points in browser and Node",()=>{
  const p=packet("l1","A");
  const response=simulated(p);
  const quote={...citation(p),start:2,end:6,quote:"Café"};
  response.citations=[quote];
  const browser=runInNewContext(browserSource+"\nvalidate");
  for(const check of [validate,browser]){
    assert.equal(check(p,response),response);
    for(const patch of [{start:3,end:7},{quote:"Cafe\u0301"},{quote:"CAFE"},{end:2},{end:7},
      {start:-1},{end:6.1},{id:"invented"},{side:"other"},{label:"leak"},{end:9999}]){
      assert.throws(()=>check(p,{...response,citations:[{...quote,...patch}]}));
    }
    assert.throws(()=>check(p,{...response,citations:[quote,{...quote,side:"oppose"}]}));
  }
});

test("SIMULATED hidden evidence and borrowed citations fail even for shared source text",()=>{
  for(const [earlier,later,anchor] of [
    ["p1","p2","release"],["p3","p4","rider"],["l1","l2","register"],
    ["l3","l4","annex"],["l5","l6","correction"]
  ]){
    const a=packet(earlier,"A"),b=packet(later,"A");
    const index=b.evidence.findIndex(e=>e.id.endsWith("-"+anchor));
    assert.ok(index>=0);
    assert.ok(!JSON.stringify(a).includes(b.evidence[index].text));
    assert.throws(()=>validate(a,{...simulated(a),citations:[citation(b,index)]}));
    assert.throws(()=>validate(a,{...simulated(a),citations:[citation(b)]}));
    // Even if an event were accidentally added to the visible list, recheck both dates.
    assert.throws(()=>validate({...a,evidence:[...a.evidence,b.evidence[index]]},
      {...simulated(a),citations:[citation(b,index)]}));
  }
});

test("SIMULATED strict import rejects leaked fields, stale versions and incompatible quantities",()=>{
  const p=packet("p1","A");
  const u=simulated(p);
  validate(p,u);
  for(const patch of [{key:"answer"},{schema:"old"},{version:"stale"},{id:"p1"},{slot:"B"},
    {revision:2},{unit:"page"},{label:"UNKNOWN"},{covered:0},{excess:0},{confidence:1},{work:""},
    {exception:[]},{rationale:" "},{question:""},{next:""},{elapsedMs:-1},{submittedAt:"2026"},
    {citations:[]},{citations:[null]}])assert.throws(()=>validate(p,{...u,...patch}));
  const partial={...u,label:"PARTIALLY_IN_SCOPE",completeness:"complete",covered:1,excess:1,work:"new",question:""};
  validate(p,partial);
  validate(p,{...partial,label:"IN_SCOPE",covered:2,excess:0});
  validate(p,{...partial,label:"OUT_OF_SCOPE",covered:0,excess:2});
  for(const patch of [{covered:-1,excess:3},{covered:0.5,excess:1.5},{covered:"1"},{covered:null},
    {excess:2},{covered:0,excess:2},{label:"IN_SCOPE"},{completeness:"uncertain"},
    {completeness:"incomplete"},{label:"AMBIGUOUS"}])assert.throws(()=>validate(p,{...partial,...patch}));
  const q=packet("p5","A");
  const warranty={...simulated(q),label:"IN_SCOPE",work:"defect",completeness:"complete",question:""};
  validate(q,warranty);
  assert.throws(()=>validate(q,{...warranty,covered:0,excess:0}));
  assert.equal(labels.length,5);
});
