import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {schedule,assignment} from "../research/reviewer/cases.ts";
import {collect,generate,render} from "../research/reviewer/tool.mjs";
import {validate} from "../research/reviewer/response.mjs";

function scratch(t){
  const root=mkdtempSync(join(tmpdir(),"review-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return root;
}
const {packet}=schedule("A")[0];
const sample={id:packet.id,version:packet.version,reviewer:"A",references:["Agreement §4"],
  decision:"split",covered:1,excess:3,completeness:"complete",reason:"register",
  confidence:"medium",work:"rounds",reviewedAt:"2026-04-01T00:00:00.000Z",elapsedMs:7000};

test("24 deterministic individual forms contain only the assigned public projection",t=>{
  const root=scratch(t);
  generate(root);
  const ids=new Set();
  for(const reviewer of ["A","B"]){
    const dir=join(root,"packets",reviewer);
    const list=schedule(reviewer);
    assert.equal(list.length,12);
    assert.equal(readdirSync(dir).length,12);
    assert.equal(new Set(list.map(c=>c.name)).size,12);
    for(const {packet:p,key} of list){
      ids.add(p.id);
      const html=readFileSync(join(dir,p.id+".html"),"utf8");
      assert.equal(html,render(p));
      assert.ok(!html.includes(key.reason));
      assert.doesNotMatch(html,/retrospective|attestation|reviewedAt.*2026-03-12|Reviewer [AB] ·|expectedAnswer/);
      assert.deepEqual(Object.keys(p).sort(),["demand","effective","id","known","project","records","request","reviewer","rule","version"]);
      for(const row of p.records){
        assert.deepEqual(Object.keys(row).sort(),["anchor","effective","recorded","text"]);
        assert.ok(row.effective<=p.effective&&row.recorded<=p.known);
      }
    }
  }
  assert.equal(ids.size,24);
  const strip=({packet:{reviewer,id,version,...p}})=>p;
  assert.deepEqual(schedule("A").map(strip).sort(byProject),schedule("B").map(strip).sort(byProject));
  function byProject(a,b){return a.project.localeCompare(b.project)}
  const before=readFileSync(join(root,"coordinator/key.json"));
  generate(root);
  assert.deepEqual(readFileSync(join(root,"coordinator/key.json")),before);
});

test("March records are filtered on both dates including opaque identifiers",()=>{
  for(const reviewer of ["A","B"]){
    const march=schedule(reviewer).filter(c=>c.packet.project==="Brochure");
    assert.deepEqual(march.map(c=>[c.key.covered,c.key.excess]),[[0,4],[2,2],[2,2],[3,1]]);
    assert.deepEqual(march.map(c=>c.packet.records.length),[3,4,4,5]);
    assert.doesNotMatch(render(march[0].packet),/Amendment §1|Two more rounds|2026-03-10/);
    for(const c of march.slice(0,3))assert.doesNotMatch(render(c.packet),/Cancellation 5|withdrew/);
    for(const field of ["effective","recorded"]){
      const invisible={...packet.records[0],[field]:"2026-03-06T00:00:00.000Z",text:"HIDDEN"};
      const changed=assignment({...packet,records:[...packet.records,invisible],key:"SPOILER"},reviewer);
      assert.equal(render(changed),render(march[0].packet));
    }
  }
});

test("strict response schema accepts abstention and rejects private or contradictory fields",()=>{
  validate(packet,sample);
  const unknown={...sample,decision:"unknown",reason:"missing",completeness:"incomplete",covered:null,excess:null};
  validate(packet,unknown);
  for(const patch of [{excess:2},{covered:-1,excess:5},{covered:1.5,excess:2.5},{covered:"1"},
    {reason:"missing"},{decision:"unknown",reason:"conflict"},{completeness:"uncertain"},{work:"unclear"},
    {references:[]},{references:["Cancellation 5"]},{references:["Agreement §4","Agreement §4"]},
    {reviewedAt:"yesterday"},{elapsedMs:-1},{version:"old"},{confidence:""},{freeText:"private"},
    {reviewer:"B"},{id:"altered"}])assert.throws(()=>validate(packet,{...sample,...patch}));
  assert.throws(()=>validate(packet,{...unknown,excess:0}));
  assert.throws(()=>validate(packet,{...unknown,completeness:"complete"}));
});

test("collection cannot replace a submission or accept another assignment",t=>{
  const root=scratch(t), file=join(root,"return.json");
  const save=r=>writeFileSync(file,JSON.stringify(r));
  save({...sample,version:"stale"});
  assert.throws(()=>collect(root,"A",file),/mismatch/);
  save(sample);
  assert.throws(()=>collect(root,"B",file),/Unassigned/);
  collect(root,"A",file);
  save({...sample,confidence:"high"});
  assert.throws(()=>collect(root,"A",file),{code:"EEXIST"});
  assert.deepEqual(JSON.parse(readFileSync(join(root,"responses/A",sample.id+".json"))),sample);
});
