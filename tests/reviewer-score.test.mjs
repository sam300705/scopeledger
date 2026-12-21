import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,copyFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {schedule} from "../research/reviewer/cases.ts";
import {score} from "../research/reviewer/score.mjs";
import {report} from "../research/reviewer/report.mjs";
import {simulated,rehearse} from "../research/reviewer/simulate.mjs";

function setup(t){
  const root=mkdtempSync(join(tmpdir(),"SIMULATED-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  function add(role,project,covered,patch={}){
    const {packet}=schedule(role).find(c=>c.packet.project===project);
    mkdirSync(join(root,role),{recursive:true});
    const file=join(root,role,packet.id+".json");
    writeFileSync(file,JSON.stringify({...simulated(packet,covered),...patch}));
    return file;
  }
  return {root,add};
}

test("SIMULATED empty, unpaired, constant and perfect agreement",t=>{
  const {root,add}=setup(t);
  const empty=score(root).summary;
  assert.equal(empty.completeness.agreement.percent,null);
  assert.equal(empty.A.medianMs,null);
  assert.equal(empty.neither,12);
  add("A","Checkout",2);
  add("B","Menu",null);
  const single=score(root).summary;
  assert.deepEqual([single.onlyA,single.onlyB,single.onlyBAbstains],[1,1,0]);
  assert.equal(single.exactSplit.percent,null);
  add("B","Checkout",2);
  assert.equal(score(root).summary.completeness.kappa,null);
  add("A","Menu",null);
  const s=score(root).summary;
  assert.equal(s.completeness.kappa,1);
  assert.equal(s.decision.agreement.percent,100);
  assert.equal(s.exactSplit.percent,100);
  assert.equal(s.A.fictionalReference.correctAbstention.percent,100);
});

test("SIMULATED opposing judgments, conflicting quantities, deferred and unsupported decisions",t=>{
  const {root,add}=setup(t);
  add("A","Brochure",null,{elapsedMs:0});
  add("B","Brochure",1);
  add("A","Menu",1,{confidence:"high",elapsedMs:3000});
  add("B","Menu",null);
  assert.equal(score(root).summary.decision.kappa,-1);
  assert.equal(score(root).summary.A.medianMs,1500);
  add("A","Checkout",0);
  add("B","Checkout",3);
  const {summary:s,rows}=score(root);
  assert.deepEqual(s.completeness.matrix,[[1,0,1],[0,0,0],[1,0,0]]);
  assert.ok(Math.abs(s.completeness.kappa+0.5)<1e-9);
  assert.deepEqual([s.onlyAAbstains,s.onlyBAbstains,s.exactSplit.percent],[1,1,0]);
  const a=s.A.fictionalReference;
  assert.equal(a.deferredUnits,4);
  assert.equal(a.highConfidenceUnsupported,1);
  assert.equal(a.wrongfulUnitsAnswered.count,2);
  assert.equal(s.B.fictionalReference.missedUnitsAnswered.count,2);
  assert.ok(rows[0].flags.some(f=>f.includes("acceptance")));
  assert.ok(rows.find(r=>r.family==="Checkout").flags.includes("split"));
});

test("SIMULATED invalid files stay private and duplicates exclude the pair without rewriting",t=>{
  const {root,add}=setup(t);
  const file=add("A","Menu",null);
  const original=readFileSync(file);
  copyFileSync(file,join(root,"A","copy.json"));
  add("A","Checkout",1,{version:"old"});
  add("B","Atlas",null,{reviewer:"A"});
  add("B","Menu",null,{id:"foreign"});
  add("B","Brochure",null,{references:["WITHHELD"]});
  writeFileSync(join(root,"B","bad.json"),"PRIVATE");
  const result=score(root);
  assert.equal(result.invalid.length,6);
  assert.equal(result.summary.neither,12);
  assert.doesNotMatch(JSON.stringify(result),/WITHHELD|PRIVATE/);
  assert.deepEqual(readFileSync(file),original);
});

test("SIMULATED generate, reverse collection, pair by scenario and export blinded worksheet",t=>{
  const {root}=setup(t);
  const dir=rehearse(root);
  const data=JSON.parse(readFileSync(join(dir,"evaluation.json")));
  assert.equal(data.label,"SIMULATED");
  assert.deepEqual(data.invalid,[]);
  assert.equal(data.summary.paired.count,12);
  assert.equal(data.summary.families,9);
  assert.equal(data.summary.exactSplit.percent,20);
  for(const row of data.rows){
    for(const role of ["A","B"])
      assert.equal(row[role].id,schedule(role).find(c=>c.name===row.name).packet.id);
  }
  const archived=JSON.parse(readFileSync(join(dir,"reconciliation.json")));
  assert.deepEqual(archived.reconciliation.map(r=>[r.A,r.B,r.resolution]),data.rows.map(r=>[r.A,r.B,null]));
  const sheet=readFileSync(join(dir,"adjudication.csv"),"utf8");
  assert.equal(sheet.trim().split("\n").length,13);
  assert.doesNotMatch(sheet,/trigger|register|incomplete|split|Duplicate consumption|accepted/);
  assert.match(readFileSync(join(dir,"summary.md"),"utf8"),/unavailable/);
  assert.notEqual(dir,report(root,score(root)));
});
