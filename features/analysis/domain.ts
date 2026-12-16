import type {Term} from "@/features/contracts/model";
import type {verifyEvidence} from "@/features/retrieval/verify";
import {tokens,type Score} from "@/features/retrieval/rank";

export const labels=["in_scope","out_of_scope","partially_in_scope","ambiguous","insufficient_evidence"] as const;
export type Label=typeof labels[number];
export const names:Record<Label,string>={
  in_scope:"In scope",out_of_scope:"Out of scope",partially_in_scope:"Partially in scope",
  ambiguous:"Ambiguous",insufficient_evidence:"Insufficient evidence",
};
export function decompose(text:string){
  return text.split(/(?:[;\n]+|[.!?]\s+|\s+(?:and|plus)\s+(?=(?:add|enable|provide|include|create|build|send|support|allow|integrate)\b))/i)
    .map(s=>s.replace(/^\s*[-•]\s+/,"").trim()).filter(Boolean);
}

export function overall(values:Label[]):Label{
  if(values.includes("ambiguous"))return "ambiguous";
  if(!values.length||values.includes("insufficient_evidence"))return "insufficient_evidence";
  if(values.includes("partially_in_scope")||new Set(values).size>1)return "partially_in_scope";
  return values[0];
}

const numbers=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
const ordinals=["zeroth","first","second","third","fourth","fifth","sixth","seventh","eighth","ninth","tenth","eleventh","twelfth"];
const concepts=new Map<string,string>();
for(const group of [
  "booking appointment visit", "reschedule move", "monthly month", "spending expenses expense",
  "purchase buy buying", "sms texting", "notification alert", "reminder remind", "photograph photo picture image",
  "mobile cellphone", "staff employee", "account login", "map mapping", "revision revise",
  "call calling", "automatic automatically automated", "storage store", "authentication authenticate",
  "shipment shipping", "attachment attach", "deadline due", "download downloading", "customer buyer",
]){
  const words=group.split(" ");
  for(const word of words)concepts.set(word,words[0]);
}
function normalized(text:string){
  return tokens(text).map(word=>ordinals.includes(word)?String(ordinals.indexOf(word)):numbers.includes(word)?String(numbers.indexOf(word)):word.replace(/([a-z]{3,})s$/,"$1"));
}
const generic=new Set("add allow enable provide build implement include exclude deliver create support make give client new additional extra want need use our request scope please more up maximum limit limited only".split(" "));
function topics(text:string){
  return normalized(text.replace(/text messages?/gi,"SMS").replace(/pictures? of the screen/gi,"screenshots"))
    .filter(t=>!generic.has(t)&&!/^\d+$/.test(t)).map(t=>concepts.get(t)??t);
}

export function amount(text:string){
  if(/\d[.,]\d|\d\s*[-–]\s*\d|\d+%/.test(text))return null;
  const words=normalized(text);
  const values=words.filter(t=>/^\d+$/.test(t));
  if(values.length!==1)return null;
  const n=words.indexOf(values[0]);
  const unit=words.slice(n+1).find(w=>!generic.has(w));
  return unit&&Number.isSafeInteger(Number(values[0]))?{value:Number(values[0]),unit}:null;
}

export type Finding={
  item:string;classification:Label;supporting_evidence:string[];conflicting_evidence:string[];
  applicable_constraints:string[];concise_evidence_based_rationale:string;
  unresolved_questions:string[];missing_information:string[];
  retrieval_candidates:string[];semantic_candidates:Score[];quantity:ReturnType<typeof amount>;
  deadlines:string[];integrations:string[];assumptions:string[];
};
export type Evidence=Awaited<ReturnType<typeof verifyEvidence>>[number];
export type Analysis={
  usage_id?:string;provider_usage?:import("./usage").Usage;
  analysis_id:string;baseline_version_id:string|null;request_summary:string;request_items:string[];
  overall_classification:Label;per_item_classification:Finding[];evidence:Evidence[];
  confidence_score:null;confidence_status:"uncalibrated"|"unavailable";requires_human_review:true;
  model_provider:string;model_identifier:string;prompt_version:string|null;retrieval_version:string;
  latency_ms:number;estimated_inference_cost:number|null;mode:"local"|"provider"|"manual";
};
export type Review={labels:Label[];overall:Label;note:string;action:"confirm"|"correct"|"clarify"|"manual"};
export type Entry={sequence:number;actor:string;created_at:string;result:Analysis;review:Review|null;
  reviewed_by:string|null;reviewed_at:string|null};

export function classify(item:string,candidates:Term[],semantic:Score[]=[]):Finding{
  const scores=new Map(semantic.map(s=>[s.id,s.score]));
  const query=new Set(topics(item));
  const quantity=amount(item);
  const yes:string[]=[],no:string[]=[],limits:string[]=[],unclear:string[]=[];
  const explanations:string[]=[];
  for(const c of candidates){
    const subject=new Set(topics(c.text));
    const common=[...query].filter(t=>subject.has(t));
    const similarity=scores.get(c.id)??0;
    const coverage=common.length/query.size;
    const grounded=similarity>=0.50 && common.length>0 && (coverage>=0.33||common.length>=2);
    if(!common.length||(!grounded&&coverage<0.6))continue;
    const channel=/\b(sms|email|phone|push|fax)\b/;
    const requestedChannel=[...query].find(w=>channel.test(w));
    if(requestedChannel && !subject.has(requestedChannel) && [...subject].some(w=>channel.test(w)))continue;
    const exclusion=c.category==="Exclusion"||/\b(excludes?|excluded|not included|out of scope)\b/i.test(c.text);
    const constrained=["Quantity limit","Revision limit"].includes(c.category);
    if(constrained){
      limits.push(c.id);
      const cap=amount(c.text);
      if(!quantity||!cap||quantity.unit!==cap.unit||/\b(extra|more|additional|another|increase by)\b/i.test(item)
        ||/\b(minimum|at least|from)\b/i.test(c.text)){
        unclear.push(c.id);continue;
      }
      const over=quantity.value>cap.value;
      (over?no:yes).push(c.id);
      explanations.push(`Requested ${quantity.value} versus a reviewed limit of ${cap.value} (${cap.unit}).`);
    } else if(exclusion){
      no.push(c.id);
      explanations.push("A matching term explicitly excludes the requested work.");
    } else if(c.category==="Deliverable" && (common.length===query.size||grounded) &&
      !/\b(if|unless|except|not|subject to|only|prohibits?|restricted|separately)\b/i.test(c.text)){
      if(amount(c.text)||quantity) {unclear.push(c.id);continue;}
      yes.push(c.id);
      explanations.push("The request matches a reviewed deliverable.");
    } else {
      if(c.category!=="Other")limits.push(c.id);
      unclear.push(c.id);
    }
  }
  const conflict=!!yes.length&&!!no.length;
  const ambiguous=conflict||!!unclear.length||(/\b(without|not|remove|instead of)\b/i.test(item)&&!!(yes.length||no.length));
  const classification:Label=ambiguous?"ambiguous":no.length?"out_of_scope":yes.length?"in_scope":"insufficient_evidence";
  const missing=classification==="insufficient_evidence";
  return {
    item,quantity,classification,retrieval_candidates:candidates.map(c=>c.id),
    semantic_candidates:semantic.filter(s=>candidates.some(c=>c.id===s.id)),
    deadlines:item.match(/\b(?:by|before|within|due)\s+(?:\d{4}-\d{2}-\d{2}|\d+\s+(?:days?|weeks?|months?)|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi)??[],
    integrations:item.match(/\b(?:integrate with|sync with|connect to|import from|export to)\s+[\w.-]+/gi)??[],
    assumptions:item.match(/\b(?:assuming|if|provided that|subject to)\s+[^.;]+/gi)??[],
    supporting_evidence:[...yes,...(conflict?[]:no),...unclear],conflicting_evidence:conflict?no:[],
    applicable_constraints:limits,
    concise_evidence_based_rationale:missing?"No direct contractual basis was established. Silence does not establish exclusion.":
      conflict?"The retrieved terms disagree about coverage. Precedence requires review.":
      ambiguous?"The wording, conditions or quantities need clarification.":[...new Set(explanations)].join(" "),
    unresolved_questions:ambiguous?[conflict?"Which term takes precedence?":"What conditions and total quantities apply?"]:[],
    missing_information:missing?["Supply an accepted clause that addresses this item."]:[],
  };
}
