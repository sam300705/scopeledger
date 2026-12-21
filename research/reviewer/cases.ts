import {fixture, reviewedHistory} from "../../tests/fixtures/trusted-history";
import {createHash} from "node:crypto";

const march=(day:number)=>new Date(Date.UTC(2026,2,day)).toISOString();
const rule="One consolidated feedback batch counts when the editor accepts it for revision. Warranty repairs are separate.";
type RecordLine={anchor:string; text:string; effective:string; recorded:string};
const line=(anchor:string,text:string,day=1,known=day):RecordLine=>
  ({anchor,text,effective:march(day),recorded:march(known)});
type Key={covered:number|null; excess:number|null; reason:string};
type Scenario={
  name:string; project:string; demand:number; effective:string; known:string;
  rule:string; request:string; records:RecordLine[]; key:Key;
};

function brochure(day:number,known:number,covered:number):Scenario{
  const query={effective:march(day),known:march(known),demand:4};
  const data=fixture(query);
  const history=reviewedHistory(query,data);
  if(!history)throw Error("March evidence failed validation");
  // Only the validated subset may cross into a reviewer packet. No attestation or computed outcome.
  const records=history.events.map(e=>{
    const ids=data.rows.find(r=>r.event.id===e.id)!.provenance.batches;
    return {anchor:e.evidence.anchor,text:e.evidence.text+(ids.length?" "+ids.join(", "):""),
      effective:e.effective,recorded:e.recorded};
  });
  return {...query,name:"March "+day+"/"+known,project:"Brochure",rule,
    request:"Please add four revision rounds.",records,
    key:{covered,excess:4-covered,reason:"Fixture assumes the register is complete and completed batches were accepted. Flag disagreement with those assumptions separately."}};
}

function scenario(project:string,name:string,records:RecordLine[],reason:string,covered:number|null=null,
  request="Please add three revision rounds.",policy=rule):Scenario{
  return {project,name,demand:3,effective:march(20),known:march(20),request,rule:policy,records,
    key:{covered,excess:covered===null?null:3-covered,reason}};
}
const grant=line("Agreement §2","Four revision rounds included in March.");
const used=line("Editor log","Accepted batches A1 and A2 for revision.",3);
const cases=[
  brochure(5,5,0),brochure(5,10,2),brochure(5,11,2),brochure(11,11,3),
  scenario("Menu","Duplicate consumption",[grant,used,line("Import","A2 recorded again under a different invoice. Batch identity unverified.",4)],
    "Resolve the repeated identifier before counting."),
  scenario("Atlas","Missing evidence",[line("Index","The signed schedule defines the number of rounds. Schedule unavailable."),used],
    "The governing grant is absent."),
  scenario("Catalog","Invalid correction",[grant,used,line("Adjustment","Reverse one round for batch Z8.",6)],
    "No visible original consumption for Z8."),
  scenario("Poster","Conflicting amendments",[grant,used,line("Annex A","Replace the March cap with five.",6),line("Annex B","Replace the March cap with three.",6)],
    "Both amendments apply on the same date with no stated precedence."),
  scenario("Microsite","Wrong unit",[line("Order","Includes four hours of design work."),used],
    "Hours do not establish revision rounds."),
  scenario("Checkout","Warranty and additions",[grant,used,line("Warranty","The reported checkout defect is covered by warranty. Repairs consume no rounds."),line("Register","A1 and A2 are all accepted batches. No holds or amendments.",20)],
    "Two available rounds. Separate the covered repair from three requested rounds.",2,
    "Repair the reported checkout defect and add three revision rounds."),
  scenario("Newsletter","Incomplete history",[grant,used,line("Register","Entries for March 7–12 are unavailable.",13)],
    "Use and holds in the missing interval are unknown."),
  scenario("Dashboard","Ambiguous acceptance",[grant,line("Studio note","One batch delivered and one draft shared. No acceptance recorded.",5)],
    "Counting trigger is undefined.",null,"Please add three revision rounds.",
    "A revision counts when finished. The agreement does not define finished.")
];

export const digest=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function assignment(s:Scenario,reviewer:"A"|"B"){
  const {effective,known,project,request,demand}=s;
  const records=s.records.filter(e=>e.effective<=effective&&e.recorded<=known)
    .map(({anchor,text,effective,recorded})=>({anchor,text,effective,recorded}));
  const visible={reviewer,project,request,demand,rule:s.rule,effective,known,records};
  // Identifiers depend only on material the reviewer may see.
  const id=digest([reviewer,project,effective,known]).slice(0,16);
  return {...visible,id,version:digest(["rounds-v1",visible])};
}
export function schedule(reviewer:"A"|"B"){
  // Keep March views chronological with unrelated questions between them.
  const order=reviewer==="A"?[0,4,5,1,6,7,2,8,9,3,10,11]:[0,11,10,1,9,8,2,7,6,3,5,4];
  return order.map(i=>({packet:assignment(cases[i],reviewer),name:cases[i].name,key:cases[i].key}));
}
