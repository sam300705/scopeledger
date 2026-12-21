import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {project} from "../benchmark-v2/design.mjs";

const read = file => JSON.parse(readFileSync(new URL(file,import.meta.url),"utf8"));
const sources = {
  museum:read("../benchmark-v2/practice.json"),
  localization:read("./localization.json")
};
const tags = [
  ["knowledge","acceptance","reservation"], ["knowledge","acceptance","release"],
  ["effective","amendment"], ["effective","amendment"], ["warranty"], ["warranty"],
  ["knowledge","missing"], ["knowledge","missing"], ["knowledge","retroactive","exclusion"],
  ["knowledge","retroactive","exclusion"], ["effective","duplicate","correction","deficit","negation"],
  ["effective","duplicate","correction","deficit","negation"]
];
export const cases = Object.freeze(Object.entries(sources).flatMap(([family,source]) =>
  source.items.map(({id},index)=>{
    const first = index - index%2;
    const pair = source.items[first].id + source.items[first+1].id.slice(1);
    return Object.freeze({id,family,pair,variant:index%2?"b":"a",partition:"public",
      tags:Object.freeze(tags[index+(family==="museum"?0:6)])});
  })
));

const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const labels = Object.freeze(["IN_SCOPE","OUT_OF_SCOPE","PARTIALLY_IN_SCOPE","AMBIGUOUS","INSUFFICIENT_EVIDENCE"]);

// Bind the immutable request and exact visible source snapshot to each role.
// Case names, comparison tags, hidden event hashes and sibling IDs never cross this boundary.
export function packet(id,slot){
  const item = cases.find(c=>c.id===id);
  if(!item || !["A","B","J"].includes(slot))throw Error("Unknown case or role.");
  const source = sources[item.family];
  const {request,T,K,evidence} = project(source,source.items.find(i=>i.id===id));
  const museum = item.family==="museum";
  const repair = museum && request.startsWith("Correct ");
  const action = request.replace(/^Cancel the invoice request\. /,"");
  const end = [...request].length;
  const start = end - [...action].length;
  const visible = {
    schema:"annotation-v1", language:"en", request,action,start,end,T,K,
    contract:museum?"June schedule v1":"Localization L1",
    obligation:repair?"Recording fault correction":museum?"Narration pickups":"Page translation",
    period:"2026-06 UTC", unit:repair?null:museum?"pickup":"page",
    demand:repair?null:request.includes("three ")?3:2,
    rule:repair?"Check for a verified recording fault separately.":
      museum?"Count signed studio acceptances and active bookings.":"Count signed source-page IDs per target language under the applicable terms."
  };
  const scope = hash([visible,evidence]).slice(0,16);
  const records = evidence.map(e=>({...e,id:scope+"-"+e.id}));
  return {...visible,evidence:records,slot,id:hash([scope,slot]).slice(0,24),version:hash([visible,records,slot])};
}

// Embedded in the form and reapplied on import against a freshly projected packet.
// Callers must never take the packet from the submission.
function check(p,r){
  function requireValue(ok,message){ if(!ok)throw Error(message); }
  function exact(value,keys){
    requireValue(value && typeof value==="object" && !Array.isArray(value) &&
      Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k)),
      "Unexpected or missing fields.");
  }
  const integer = n=>Number.isSafeInteger(n) && n>=0;
  const instant = s=>typeof s==="string" && Number.isFinite(Date.parse(s)) && new Date(s).toISOString()===s;
  const fixed = ["schema","id","slot","version","unit"];
  exact(r,[...fixed,"revision","label","covered","excess","confidence","completeness","work","exception",
    "rationale","question","next","elapsedMs","submittedAt","citations"]);
  requireValue(fixed.every(k=>r[k]===p[k]) && r.revision===1,"Assignment, unit or revision mismatch.");
  requireValue(labels.includes(r.label) && ["low","medium","high"].includes(r.confidence) &&
    ["complete","incomplete","uncertain"].includes(r.completeness) &&
    ["new","defect","unclear"].includes(r.work),"Choose classification, confidence, completeness and work type.");
  requireValue(integer(r.elapsedMs) && instant(r.submittedAt),"Invalid submission time.");
  const unknown = r.label==="AMBIGUOUS" || r.label==="INSUFFICIENT_EVIDENCE";
  for(const key of ["exception","rationale","next","question"]){
    const text = r[key];
    requireValue(typeof text==="string" && [...text].length<=2000 &&
      (text.trim() || (key==="question" && !unknown)),"Enter "+key+" (maximum 2000 characters).");
  }
  const {covered,excess} = r;
  if(unknown || p.demand===null){
    requireValue(covered===null && excess===null,"Leave both quantities blank for uncertain or non-countable decisions.");
  }else{
    requireValue(r.completeness==="complete" && integer(covered) && integer(excess) &&
      covered+excess===p.demand,"A split needs a complete record and whole nonnegative quantities totaling demand.");
    const label = covered===0?"OUT_OF_SCOPE":excess===0?"IN_SCOPE":"PARTIALLY_IN_SCOPE";
    requireValue(label===r.label,"Quantities conflict with classification.");
  }
  requireValue(Array.isArray(r.citations) && r.citations.length>0 && r.citations.length<=p.evidence.length,
    "Cite one or more distinct records.");
  const used = new Set();
  for(const citation of r.citations){
    exact(citation,["id","side","start","end","quote"]);
    const {id,side,start,end,quote} = citation;
    const event = p.evidence.find(e=>e.id===id);
    requireValue(event && !used.has(id) && ["support","oppose"].includes(side) &&
      instant(event.effective) && instant(event.recorded) && event.effective<=p.T && event.recorded<=p.K,
      "Cite each visible source at most once and specify its side.");
    used.add(id);
    const chars = [...event.text];
    requireValue(integer(start) && integer(end) && start<end && end<=chars.length && typeof quote==="string" &&
      quote.trim() && chars.slice(start,end).join("")===quote,"Exact quote and Unicode offsets must match the source.");
  }
  return r;
}
export {check as validate};
export const browserSource = "const labels="+JSON.stringify(labels)+";\nconst validate="+check.toString()+";";
