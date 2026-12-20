import {isDeepStrictEqual as equal} from "node:util";
import {example,scope} from "../../features/entitlements/example";
import {instant,preview,type Event,type History,type Query} from "../../features/entitlements/preview";

const march=(day:number)=>new Date(Date.UTC(2026,2,day)).toISOString();
const policy={
  ...scope,zone:"UTC",language:"en",deliverable:"March brochure",actor:"fictional editor",
  trigger:"Editor accepts a consolidated client feedback batch for revision. Exclude warranty defects.",
  start:march(1),end:march(32),reviewed:march(1),
  rule:"One consolidated client feedback batch per revision round. Warranty defects are separate.",
};

// Independent synthetic source register. Never issue a review from the candidate rows.
function source(id:string,kind:Event["kind"],units:number,day:number,known:number,text:string,
                batches:string[]=[],target?:string){
  return {
    provenance:{...scope,file:"brochure-log-v1",anchor:id,batches},
    event:{...scope,id,kind,units,effective:march(day),recorded:march(known),target,
      evidence:{source:"Fictional project file",anchor:id,text}},
  };
}
const grant=source("Agreement §4","grant",5,1,1,"Five revision rounds in March.");
const usage=source("Delivery log 4","consume",4,3,3,"Four feedback batches completed.",["B1","B2","B3","B4"]);
const hold=source("Hold 5","reserve",1,4,4,"One additional round held.");
const amendment=source("Amendment §1","amend",2,1,10,"Two more rounds effective March 1.");
const release=source("Cancellation 5","release",1,11,11,"The client withdrew the held batch.",[],"Hold 5");
const initial=[grant,usage,hold];
const revised=[...initial,amendment];
const full=[...revised,release];
function attest(day:number,known:number,rows:typeof full){
  return {review:{effective:march(day),known:march(known),complete:true,conflicts:[] as string[]},
    reviewer:"fictional reviewer",reviewedAt:march(12),revision:1,policy,rows};
}
const reviews=[attest(5,5,initial),attest(5,10,revised),attest(5,11,revised),attest(11,11,full)];

export function fixture(q:Query){
  const {term,events}=example(q);
  const attestation=reviews.find(a=>a.review.effective===q.effective&&a.review.known===q.known);
  if(!attestation)throw new Error("No such March fixture");
  return structuredClone({term,attestation,rows:events.map(event=>({
    event,provenance:full.find(r=>r.event.id===event.id)!.provenance,
  }))});
}

type Fixture=ReturnType<typeof fixture>;
export function reviewedHistory(q:Query,input:Fixture):History|undefined{
  const pinned=reviews.find(a=>a.review.effective===q.effective&&a.review.known===q.known);
  if(!pinned||!equal(input.attestation,pinned))return;
  const {zone,language,deliverable,actor,trigger,...term}=pinned.policy;
  if(!equal(input.term,term))return;

  const remaining=new Map(pinned.rows.map(row=>[row.event.id,row]));
  const consumed=new Set<string>();
  const events:Event[]=[];
  for(const row of input.rows){
    const e=row.event;
    if(!instant(e.recorded))return;
    if(e.recorded>q.known)continue;
    if(!instant(e.effective))return;
    if(e.effective>q.effective)continue;
    if(e.kind==="consume"){
      const ids=row.provenance?.batches;
      if(!Array.isArray(ids)||ids.length!==e.units)return;
      for(const id of ids){
        if(!id||consumed.has(id))return;
        consumed.add(id);
      }
    }
    // Bind every visible field, including source owner, anchor, text and correction link.
    if(!equal(row,remaining.get(e.id)))return;
    remaining.delete(e.id);
    events.push(e);
  }
  if(remaining.size)return;
  return {term:input.term,events,review:input.attestation.review};
}

export function offlinePreview(q:Query,input:Fixture){
  const history=reviewedHistory(q,input);
  return {result:preview(scope,q,history),review:history?{
    revision:input.attestation.revision,reviewedAt:input.attestation.reviewedAt,
    retrospective:input.attestation.reviewedAt>q.known,
  }:null};
}
