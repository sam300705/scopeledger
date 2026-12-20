// Read-only. All records and review assertions must come from a trusted adapter.
// The browser supplies only demand and the two observation times.
export type Scope = {
  workspace:string; project:string; baseline:string; obligation:string;
  unit:string; period:string;
};
export type Evidence = {source:string; anchor:string; text:string};
export type Event = Scope & {
  id:string; kind:"grant"|"amend"|"consume"|"reverse"|"reserve"|"release";
  units:number; effective:string; recorded:string; evidence:Evidence; target?:string;
};
export type History = {
  term:Scope & {rule:string; start:string; end:string; reviewed:string};
  events:readonly Event[];
  // A review attests to a specific pair of cutoffs. Never reuse today's
  // completeness assertion for a historical reconstruction.
  review:{effective:string; known:string; complete:boolean; conflicts:readonly string[]};
};
export type Query = {effective:string; known:string; demand:number};
type Trace = Evidence & {id:string; effective:string; recorded:string; kind:Event["kind"]; units:number; target?:string};
type EvidenceSides = {supportsExcess:Trace[]; challengesExcess:Trace[]};
export function unknown(reason:string,conflicts:readonly string[]=[]){
  return {status:"unknown" as const,reason,conflicts:[...conflicts],covered:null,excess:null,
    balance:null,deficit:null,supportsExcess:[],challengesExcess:[]};
}
export function instant(value:string){
  return typeof value==="string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString()===value;
}
const fields=["workspace","project","baseline","obligation","unit","period"] as const;
const present=(v:string)=>typeof v==="string" && !!v.trim();
const same=(a:Scope,b:Scope)=>fields.every(k=>present(a[k])&&a[k]===b[k]);
const positive=(n:number)=>Number.isSafeInteger(n)&&n>0;

export function preview(scope:Scope,query:Query,history?:History){
  const {effective,known,demand}=query;
  if(!positive(demand))return unknown("Specify a positive whole number of additional rounds.");
  if(!instant(effective)||!instant(known))return unknown("Both UTC cutoffs are required.");
  if(!history)return unknown("No reviewed entitlement and complete usage history for this version.");
  const {term,review}=history;
  if(!same(scope,term)||term.unit!=="revision-round")return unknown("Incompatible obligation, scope, unit or period.");
  if(!instant(term.reviewed)||term.reviewed>known||!present(term.rule))
    return unknown("A reviewed definition of a round is missing at this cutoff.");
  if(!instant(term.start)||!instant(term.end)||effective<term.start||effective>=term.end)
    return unknown("The effective time is outside the reviewed period.");
  if(!review||review.effective!==effective||review.known!==known||review.complete!==true||!Array.isArray(review.conflicts))
    return unknown("Usage history is incomplete for these cutoffs.");
  if(review.conflicts.length)return unknown("Resolve conflicting terms or precedence.",review.conflicts);

  if(!Array.isArray(history.events))return unknown("No reviewed event history.");
  const visible=new Map<string,Event>();
  for(const e of history.events){
    if(!instant(e.recorded))return unknown("Missing recording time.");
    if(e.recorded>known)continue;
    if(!instant(e.effective))return unknown("Missing effective time.");
    if(e.effective>effective)continue;
    if(!same(e,scope)||e.effective<term.start)return unknown("Event belongs to another term, unit or period.");
    if(!present(e.id)||visible.has(e.id))return unknown("Event identity is missing or duplicated.");
    if(!e.evidence||![e.evidence.source,e.evidence.anchor,e.evidence.text].every(present))
      return unknown("Missing source evidence.");
    if(!positive(e.kind==="amend"?Math.abs(e.units):e.units))
      return unknown("Invalid event quantity.");
    visible.set(e.id,e);
  }
  const events=[...visible.values()].sort((a,b)=>a.effective.localeCompare(b.effective)||a.id.localeCompare(b.id));
  const grants=events.filter(e=>e.kind==="grant");
  if(grants.length!==1)return unknown("Exactly one applicable grant is required.");
  const adjusted=new Set<string>();
  const evidence:EvidenceSides={supportsExcess:[],challengesExcess:[]};
  let allowance=0,consumed=0,reserved=0;
  for(const e of events){
    if(e.effective<grants[0].effective)return unknown("Event predates its grant.");
    const correction=e.kind==="reverse"||e.kind==="release";
    if(correction){
      const parent=e.target&&visible.get(e.target);
      if(!parent||parent.kind!==(e.kind==="reverse"?"consume":"reserve")||
        parent.effective>e.effective||parent.recorded>e.recorded)
        return unknown("Correction lacks an eligible original event.");
      if(adjusted.has(parent.id)||e.units>parent.units)
        return unknown("Duplicate or excessive correction.");
      adjusted.add(parent.id);
    }else if(e.target!==undefined)return unknown("Unexpected correction link.");
    switch(e.kind){
      case "grant":case "amend":allowance+=e.units;break;
      case "consume":consumed+=e.units;break;
      case "reverse":consumed-=e.units;break;
      case "reserve":reserved+=e.units;break;
      case "release":reserved-=e.units;break;
      default:return unknown("Unsupported event.");
    }
    if(![allowance,consumed,reserved].every(Number.isSafeInteger))return unknown("Quantity exceeds safe precision.");
    const trace:Trace={...e.evidence,id:e.id,effective:e.effective,recorded:e.recorded,kind:e.kind,units:e.units,
      ...(e.target?{target:e.target}:{})};
    if(e.kind==="grant"||e.kind==="consume"||e.kind==="reserve"||e.units<0)evidence.supportsExcess.push(trace);
    if(e.kind==="grant"||correction||(e.kind==="amend"&&e.units>0))evidence.challengesExcess.push(trace);
  }
  if(allowance<0||!Number.isSafeInteger(consumed+reserved))return unknown("Inconsistent allowance or usage.");
  const net=allowance-consumed-reserved;
  const balance=Math.max(0,net),covered=Math.min(balance,demand);
  return {status:"calculated" as const,scope:{...scope},rule:term.rule,allowance,consumed,reserved,
    balance,deficit:Math.max(0,-net),covered,excess:demand-covered,conflicts:[],...evidence};
}
