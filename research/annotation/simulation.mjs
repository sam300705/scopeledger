// Coordinator-only scripted decisions for public practice. No model or human input.
// Positive anchors support the conclusion. Negative anchors supply counterevidence.
import {packet,validate} from "./schema.mjs";

const author={
  p1:[1,["terms","-log"],"Four acceptances plus one booking leave one of six pickups. Delivery alone does not count."],
  p2:[2,["terms","-log","release"],"The cancellation restores the booking. Six less four signed pickups leaves two."],
  p3:[2,["terms","-log","release"],"Four accepted pickups and the cancelled booking leave two available for three requested."],
  p4:[3,["terms","-log","release","rider"],"The effective rider adds two. Eight less four accepted pickups leaves enough for three."],
  p5:["IN_SCOPE",["repair","fault"],"The engineer verified clipping on track 12. Repair is covered outside the pickup allowance."],
  p6:["INSUFFICIENT_EVIDENCE",["repair","-fault"],"Only track 12 has a verified recording fault.",
    "Can the engineer verify a fault on track 13?"],
  l1:["INSUFFICIENT_EVIDENCE",["gap","-schedule"],"The four-page cap alone cannot establish prior French use.",
    "Can we recover the French register through June 6?"],
  l2:[1,["schedule","-gap","register"],"Three signed French pages in the recovered register leave one page."],
  l3:[0,["exclude","schedule"],"Schedule A excludes customer invoices. The manual allowance cannot cover these invoice pages."],
  l4:["AMBIGUOUS",["schedule","exclude","-annex"],"Equally ranked schedules disagree about invoice coverage.",
    "Which signed schedule takes priority for invoice translation?"],
  l5:[0,["usage","schedule"],"Five signed German pages exhaust four. The earlier deficit of one is separate from both new pages."],
  l6:[1,["schedule","-usage","correction"],"The effective correction removes two duplicate approvals. Three signed pages leave one."]
};

// Deliberate mistakes exercise disagreement, including a third resolution on p1.
const responses={
  A:{
    p1:[0,["terms","log"],"Counting the delivery and booking alongside four acceptances uses all six."],
    p3:[1,["terms","-log","release"],"I counted the pending delivery too, leaving one after cancellation."]
  },
  B:{
    p1:[2,["terms","-log"],"I counted four acceptances and disregarded the booking, leaving two."],
    p4:[2,["terms","-log","release"],"I used the original grant of six and subtracted four accepted pickups."],
    l1:[2,["schedule"],"I assumed no prior French use and allocated both pages from the four-page allowance."],
    l6:[0,["usage","schedule"],"The certified total of five pages exceeds the four-page cap."]
  },
  J:author
};

export function simulated(id,slot){
  const p=packet(id,slot);
  const [decision,anchors,reason,question=""]=responses[slot][id]??author[id];
  const covered=typeof decision==="number"?decision:null;
  const label=covered===null?decision:covered===0?"OUT_OF_SCOPE":
    covered===p.demand?"IN_SCOPE":"PARTIALLY_IN_SCOPE";
  const citations=anchors.map(anchor=>{
    const side=anchor.startsWith("-")?"oppose":"support";
    const suffix=anchor.replace(/^-/,"");
    const source=p.evidence.find(e=>e.id.endsWith("-"+suffix));
    if(!source)throw Error("SIMULATED citation outside visible projection");
    const quote=source.text;
    return {id:source.id,side,start:0,end:[...quote].length,quote};
  });
  const defect=id==="p5"||id==="p6";
  return validate(p,{
    schema:p.schema,id:p.id,slot,version:p.version,unit:p.unit,revision:1,
    label,covered,excess:covered===null?null:p.demand-covered,
    confidence:question?"low":slot==="B"?"medium":"high",
    completeness:label==="INSUFFICIENT_EVIDENCE"?"incomplete":"complete",
    work:defect?"defect":"new",
    exception:defect?"Verified faults bypass pickups":id==="l3"||id==="l4"?"Invoice exclusion":"None asserted",
    rationale:"SIMULATED — "+reason,question,
    next:question?"Clarify before review":"Submit for manual review",
    elapsedMs:{A:12000,B:15000,J:24000}[slot],
    submittedAt:"2026-07-01T0"+{A:1,B:2,J:3}[slot]+":00:00.000Z",citations
  });
}
