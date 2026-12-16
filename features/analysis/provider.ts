import {policy} from "./usage";
import {env} from "cloudflare:workers";
import {z} from "zod";
import {labels,type Finding,type Evidence} from "./domain";

// Optional private Worker binding. No public endpoints, provider keys or tools are exposed to the client.
type Binding={fetch:(request:Request)=>Promise<Response>};
const ids=z.array(z.string().max(44)).max(6);
const response=z.object({
  usage:z.object({
    input_tokens:z.number().int().nonnegative(),output_tokens:z.number().int().nonnegative(),
    cost_micros:z.number().int().nonnegative().optional(),
  }).strict().optional(),
  model:z.string().min(1).max(100),
  results:z.array(z.object({
    classification:z.enum(labels),support:ids,conflict:ids,
    question:z.string().max(300),missing:z.string().max(300),
  }).strict()).max(10),
}).strict();

export function provider(){
  const limits=policy();
  const service=(env as {SCOPE_CLASSIFIER?:Binding}).SCOPE_CLASSIFIER;
  return limits?.CLASSIFIER_OFFLINE==="false"&&typeof service?.fetch==="function"?service:undefined;
}
export async function classifyWithModel(binding:Binding,items:Finding[],evidence:Evidence[],signal:AbortSignal,reservation:{id:string;cost:number}){
  const input=items.map(f=>({item:f.item,clauses:evidence.filter(c=>f.retrieval_candidates.includes(c.id))
    .map(({id,category,text})=>({id,category,text}))}));
  signal.throwIfAborted();
  const raw=await binding.fetch(new Request("https://classifier.internal/classify",{
    method:"POST",signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),headers:{"Content-Type":"application/json","Idempotency-Key":reservation.id,"X-Max-Cost-Micros":String(reservation.cost)},
    body:JSON.stringify({version:"scope-v1",input}),
  }));
  if(!raw.ok)throw Error("Provider unavailable");
  const data=response.parse(await raw.json());
  if(data.results.length!==items.length)throw Error("Incomplete inference");
  const findings=items.map((item,i)=>{
    const {classification,support,conflict,question,missing}=data.results[i];
    const all=[...support,...conflict];
    if(new Set(all).size!==all.length||all.some(id=>!item.retrieval_candidates.includes(id)))throw Error("Invalid citation");
    if(classification!=="insufficient_evidence"&&!support.length)throw Error("Missing citations");
    const positive=support.some(id=>evidence.some(c=>c.id===id&&["Deliverable","Quantity limit","Revision limit"].includes(c.category)));
    if(classification==="in_scope"&&(!positive||item.classification==="out_of_scope"))throw Error("Unsupported inclusion");
    if(classification==="partially_in_scope"&&(!positive||support.length<2))throw Error("Incomplete support");
    if(item.conflicting_evidence.some(id=>!all.includes(id)))throw Error("Conflict omitted");
    if(conflict.length&&classification!=="ambiguous")throw Error("Unresolved conflict");
    if(classification==="out_of_scope"&&!support.some(id=>evidence.some(c=>c.id===id&&c.category==="Exclusion"))&&
      item.classification!=="out_of_scope")throw Error("Unjustified exclusion");
    if(item.conflicting_evidence.length&&classification!=="ambiguous")throw Error("Conflict ignored");
    if(item.applicable_constraints.length&&item.classification==="out_of_scope"&&classification==="in_scope")throw Error("Limit ignored");
    const reasons={
      in_scope:"The model found support in the cited terms.",
      out_of_scope:"The model identified an exclusion or exceeded limit.",
      partially_in_scope:"Only part of the requested work is supported by the cited terms.",
      ambiguous:"The interpretation or precedence needs clarification.",
      insufficient_evidence:"The model could not establish coverage from these passages.",
    };
    return {...item,classification,supporting_evidence:support,conflicting_evidence:conflict,
      concise_evidence_based_rationale:reasons[classification],
      unresolved_questions:question?[question]:[],missing_information:missing?[missing]:[]};
  });
  return {findings,model:data.model,usage:data.usage};
}
