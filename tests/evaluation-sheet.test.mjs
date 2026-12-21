import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync,symlinkSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {generate,accept} from "../research/evaluation/sheet.mjs";
import {packet} from "../research/annotation/schema.mjs";

test("SIMULATED A0 preserves visible evidence, Unicode offsets, explicit zero and unknown quantities",t=>{
  const root=mkdtempSync(join(tmpdir(),"SIMULATED-A0-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const path=stem=>join(root,stem+".xlsx");
  const blank=generate("l2",path("blank"));
  assert.throws(()=>generate("l2",blank),{code:"EEXIST"});
  assert.throws(()=>generate("../l2",path("attack")));
  assert.throws(()=>generate("l2",root+"/../bad.xlsx"));
  assert.throws(()=>accept("l2",blank));
  symlinkSync(blank,path("link"));
  assert.throws(()=>accept("l2",path("link")));
  execFileSync("python3",["-c",`
from openpyxl import load_workbook
b=load_workbook("blank.xlsx")
assert b.sheetnames==["Decision"]
s=b.active
assert s["D8"].value.startswith("🌐 Café")
assert s["A11"].value is None
assert all(c.data_type!="f" and (c.protection.locked or c.value is None) for row in s for c in row)
s["E8"],s["F8"],s["G8"]="support",2,6
s["E10"]="oppose"
for i,v in enumerate(["OUT_OF_SCOPE","complete","new","high",0,2,"none","SIMULATED",None,"Review","2026-06-30T12:00:00.000Z",33],16):
 s["B"+str(i)]=v
b.save("numeric.xlsx")
for pos,value,name in [("D8","altered","tampered"),("B23","=SUM(1,1)","formula"),("G8",None,"offset"),("B21",1,"invalid")]:
 old=s[pos].value
 s[pos]=value
 b.save(name+".xlsx")
 s[pos]=old
s["B16"],s["B17"],s["B24"]="INSUFFICIENT_EVIDENCE","uncertain","Which pages count?"
s["B20"],s["B21"]=None,None
b.save("unknown.xlsx")
`],{cwd:root});
  const original=readFileSync(path("numeric"));
  const r=accept("l2",path("numeric"));
  assert.deepEqual(readFileSync(path("numeric")),original);
  assert.deepEqual([r.id,r.slot,r.covered,r.excess,r.elapsedMs],[packet("l2","A").id,"A",0,2,33000]);
  assert.equal(r.citations[0].quote,"Café");
  assert.equal(r.citations[1].quote,packet("l2","A").evidence[2].text);
  const unknown=accept("l2",path("unknown"));
  assert.deepEqual([unknown.covered,unknown.excess],[null,null]);
  for(const name of ["tampered","formula","offset","invalid"])assert.throws(()=>accept("l2",path(name)));
  assert.throws(()=>accept("l1",path("numeric")));
});

import {cases} from "../research/annotation/schema.mjs";
import {simulated} from "../research/annotation/simulation.mjs";
import {rehearse} from "../research/annotation/tool.mjs";
import {evaluate} from "../research/evaluation/evaluate.mjs";
import {returns} from "../research/evaluation/tool.mjs";
import {mkdirSync,writeFileSync} from "node:fs";
import {dirname} from "node:path";

test("SIMULATED all 12 spreadsheets round trip against structured responses and locked references",t=>{
  const root=mkdtempSync(join(tmpdir(),"SIMULATED-paired-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const refs=dirname(rehearse(root));
  const dir=join(root,"returns");
  for(const arm of ["A0","A1"])mkdirSync(join(dir,arm),{recursive:true});
  for(const {id} of cases){
    generate(id,join(root,id+".xlsx"));
    writeFileSync(join(dir,"A1",id+".json"),JSON.stringify(simulated(id,"B")));
  }
  execFileSync("python3",["-c",`
import json,sys,openpyxl
for case,r in json.load(sys.stdin).items():
    book=openpyxl.load_workbook(case+".xlsx")
    s=book.active
    for i,k in enumerate("label completeness work confidence covered excess exception rationale question next submittedAt".split(),16):
        s["B"+str(i)]=r[k]
    s["B27"]=r["elapsedMs"]//1000
    for c in r["citations"]:
        row=next(i for i in range(8,15) if s["A"+str(i)].value==c["id"])
        s["E"+str(row)]=c["side"]
    book.save(case+"-filled.xlsx")
`],{cwd:root,input:JSON.stringify(Object.fromEntries(cases.map(({id})=>[id,simulated(id,"A")])))});
  for(const {id} of cases){
    const response=accept(id,join(root,id+"-filled.xlsx"));
    writeFileSync(join(dir,"A0",id+".json"),JSON.stringify(response));
  }
  const {report}=evaluate(returns(dir),{replicates:25},refs);
  assert.equal(report.matched,12);
  assert.equal(report.arms.A0.classification.accuracy.count,11);
  assert.equal(report.arms.A1.classification.accuracy.count,8);
  assert.equal(report.arms.A0.units.pickup.wrongfulUnitsAnswered.count,2);
});
