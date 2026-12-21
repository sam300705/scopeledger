import {test} from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {generate,accept,compare} from "../research/baseline/compare.mjs";
import {schedule} from "../research/reviewer/cases.ts";
import {simulated} from "../research/reviewer/simulate.mjs";

function setup(t){
  const root=mkdtempSync(join(tmpdir(),"SIMULATED-sheet-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const arms=["sheet","html"].map(a=>join(root,a,"responses"));
  for(const path of arms)for(const role of ["A","B"])mkdirSync(join(path,role),{recursive:true});
  function submit(arm,slot,name,covered,time){
    const {packet}=schedule(slot).find(c=>c.name===name);
    writeFileSync(join(arms[arm],slot,packet.id+".json"),JSON.stringify(simulated(packet,covered,time)));
  }
  return {root,arms,submit};
}
const py=(code,...args)=>execFileSync("python3",["-c",code,...args],{stdio:"pipe"});

test("SIMULATED isolated workbooks preserve every visible row and exclude withheld facts",t=>{
  const {root}=setup(t);
  generate(root);
  const packets=["A","B"].flatMap(slot=>schedule(slot).map(x=>x.packet));
  writeFileSync(join(root,"visible.json"),JSON.stringify(packets));
  py(`from pathlib import Path
import sys,json,openpyxl,zipfile
root=Path(sys.argv[1])
assert len(list(root.glob('[AB]/*.xlsx')))==24
for p in json.loads((root/'visible.json').read_text()):
 path=root/p['reviewer']/(p['id']+'.xlsx')
 b=openpyxl.load_workbook(path)
 assert b.sheetnames==['Review']
 s=b.active
 assert s['B2'].value==p['id'] and s['D2'].value==p['version']
 assert s['A4'].value==p['rule'] and s['A5'].value==p['request']
 assert s['D19'].value==p['demand']
 assert p['known'] in s['A3'].value and p['effective'] in s['A3'].value
 for i,r in enumerate(p['records'],7):
  assert [s[f'{c}{i}'].value for c in 'ABCD']==[r[k] for k in ('anchor','effective','recorded','text')]
 assert all(c.value is None for row in s for c in row if not c.protection.locked)
 with zipfile.ZipFile(path) as z:
  raw=b''.join(z.read(f) for f in z.namelist())
  assert not any(k in raw for k in [b'Fixture assumes',b'coordinator',b'expectedAnswer',b'externalLinks',b'vbaProject'])
  if p['project']=='Brochure':
   if p['known'][:10]=='2026-03-05':assert b'Two more rounds' not in raw
   if p['effective'][:10]=='2026-03-05':assert b'withdrew' not in raw`,root);
});

test("SIMULATED round trip locks first pass, rejects tampering and keeps unknown null",t=>{
  const {root,arms}=setup(t);
  const packets=join(root,"packets");
  generate(packets);
  const edit=(file,extra)=>py(`import openpyxl,sys
b=openpyxl.load_workbook(sys.argv[1])
s=b.active
for k,v in dict(E7='yes',B13='uncertain',B14='rounds',B15='unknown',B16='trigger',B17='medium',B26='2026-04-01T00:00:00.000Z',D26=10).items():s[k]=v
${extra}
b.save(sys.argv[1])`,file);
  const first=schedule("A")[0].packet;
  const file=join(packets,"A",first.id+".xlsx");
  edit(file,"s['B19']=0");
  const submit=()=>accept(join(root,"sheet"),"A",file);
  assert.throws(submit);
  edit(file,"s['B19']=None");
  assert.throws(()=>accept(join(root,"sheet"),"B",file));
  submit();
  const saved=join(arms[0],"A",first.id+".json");
  const before=readFileSync(saved);
  assert.equal(JSON.parse(before).excess,null);
  assert.throws(submit,{code:"EEXIST"});
  edit(file,"s['D22']='=1'");
  assert.throws(submit,/Workbook rejected/);
  assert.deepEqual(readFileSync(saved),before);
});

test("SIMULATED matched denominators separate abstention, wrong units and missing cases",t=>{
  const {arms,submit}=setup(t);
  submit(0,"A","March 5/5",null);
  submit(1,"A","March 5/5",1);
  submit(0,"A","March 5/10",0);
  submit(1,"A","March 5/10",2);
  submit(1,"A","March 5/11",0);
  submit(0,"B","Missing evidence",1);
  submit(1,"B","Missing evidence",null);
  const {summary:s,rows}=compare(...arms,true);
  assert.equal(rows.filter(r=>r.family==="Brochure").length,4);
  assert.equal(s.A.matched,2);
  assert.deepEqual(s.A.missing,[10,9]);
  assert.equal(s.A.sheet.fictionalReference.deferredUnits,4);
  assert.equal(s.A.sheet.fictionalReference.wrongfulUnitsAnswered.count,2);
  assert.equal(s.A.html.fictionalReference.missedUnitsAnswered.count,1);
  assert.equal(s.B.sheet.fictionalReference.unsupported.count,1);
  assert.equal(s.B.html.fictionalReference.numericCoverage.percent,null);
  assert.equal(s.agreement[0].decision.kappa,null);
  assert.deepEqual(s.A.joint,[{count:0,total:1},{count:1,total:1}]);
});

test("no invented measures for empty roots or invalid submissions",t=>{
  const {arms}=setup(t);
  assert.match(compare(...arms).markdown,/unavailable/);
  assert.throws(()=>compare(arms[0],arms[0]),/separate/);
  writeFileSync(join(arms[0],"A","bad.json"),"{}");
  assert.throws(()=>compare(...arms),/Invalid/);
});
