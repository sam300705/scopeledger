import {test} from "node:test";
import assert from "node:assert/strict";
import {agreement,overlap} from "../research/annotation/agreement.mjs";
import {cases,packet,validate} from "../research/annotation/schema.mjs";
import {simulated} from "../research/annotation/simulation.mjs";

const rows=cases.map(({id,family})=>({id,family,A:simulated(id,"A"),B:simulated(id,"B")}));

test("SIMULATED first passes cover both training families and allow a third opinion",()=>{
  for(const {id,A,B} of rows){
    const J=simulated(id,"J");
    for(const r of [A,B,J]){
      assert.match(r.rationale,/^SIMULATED/);
      assert.deepEqual(validate(packet(id,r.slot),r),simulated(id,r.slot));
    }
  }
  assert.deepEqual(["A","B","J"].map(slot=>simulated("p1",slot).covered),[0,2,1]);
  assert.deepEqual(["A","B","J"].map(slot=>simulated("l1",slot).covered),[null,2,null]);
  assert.equal(simulated("l4","J").label,"AMBIGUOUS");
  assert.ok(simulated("l4","J").citations.some(c=>c.side==="oppose"));
  assert.equal(simulated("p5","J").covered,null);
});

test("SIMULATED raw confusion, chance correction, joint splits and one-sided abstention",()=>{
  const r=agreement(rows);
  assert.deepEqual(r.classification.matrix,[
    [2,0,1,0,0],[1,2,0,0,0],[0,1,2,0,0],[0,0,0,1,0],[1,0,0,0,1]
  ]);
  assert.equal(r.classification.agreement.count,8);
  assert.equal(r.classification.kappa,(12*8-33)/(12*12-33));
  assert.deepEqual(r.numeric,{count:4,total:8,percent:50});
  assert.equal(r.abstention.count,11);
  assert.deepEqual([r.onlyAAbstains,r.onlyBAbstains],[1,0]);
  assert.equal(r.exactCitations.count,8);
  assert.deepEqual(r.families.museum.disagreements,["p1","p3","p4"]);
  assert.deepEqual(r.families.localization.disagreements,["l1","l6"]);
  assert.deepEqual(agreement(rows.map(r=>({...r,B:r.A}))).disagreements,[]);
});

test("SIMULATED Unicode span intersection is anchor-specific and respects polarity",()=>{
  const a=simulated("l1","A"),b=structuredClone(a);
  const schedule=b.citations.find(c=>c.id.endsWith("-schedule"));
  schedule.start=2;
  schedule.end=6;
  schedule.quote="Café";
  validate(packet("l1","A"),b);
  const matching=overlap(a.citations,b.citations,"oppose");
  assert.equal(matching.length,1);
  const full=[...a.citations.find(c=>c.id===schedule.id).quote].length;
  assert.deepEqual(matching[0],{id:schedule.id,intersection:4,union:full,iou:4/full});
  schedule.side="support";
  assert.equal(overlap(a.citations,b.citations,"oppose")[0].iou,0);
  assert.equal(overlap(a.citations,b.citations).find(c=>c.id===schedule.id).intersection,4);
});

test("Missing, invalid and non-countable answers are distinct from abstention",()=>{
  const repair=rows.find(r=>r.id==="p5");
  const r=agreement([repair,{...rows[0],A:null,B:"invalid"}]);
  assert.deepEqual([r.paired,r.missing,r.invalid,r.abstention.count],[1,1,1,1]);
  assert.equal(r.classification.kappa,null);
  assert.equal(r.numeric.percent,null);
  assert.equal(r.oppose.iou,null);
  assert.equal(agreement([]).classification.agreement.percent,null);
  assert.equal(agreement([]).span.iou,null);
});
