import {z} from "zod";
import {context,record} from "@/features/contracts/access";
import type {Snapshot} from "@/features/contracts/model";
import {bm25,fuse,algorithm} from "@/features/retrieval/rank";
import {verifyEvidence} from "@/features/retrieval/verify";
import {languageHint,classify,labels,overall,type Analysis,type Review} from "@/features/analysis/domain";
import {reserve,settle,type Usage} from "@/features/analysis/usage";
import {classifyWithModel,provider} from "@/features/analysis/provider";
import {ApiError,body,db,failure,json,requireRole} from "@/lib/server";

const create=z.object({
  mode:z.enum(["local","manual","provider"]),
  items:z.array(z.string().trim().min(2).max(1000)).min(1).max(10),
  semantic:z.array(z.array(z.object({id:z.string().min(1).max(44),score:z.number().min(0.24).max(1.00001)}).strict()).max(10)
    .refine(rows=>new Set(rows.map(r=>r.id)).size===rows.length)).max(10).optional(),
  sequence:z.number().int().nonnegative(),
}).strict();
const decision=z.object({
  id:z.string().uuid(),action:z.enum(["confirm","correct","clarify","manual"]),
  labels:z.array(z.enum(labels)).min(1).max(10),note:z.string().trim().min(5).max(1500),
}).strict();

async function scope(request:Request) {
  const ctx=await context(request);
  const id=ctx.params.get("change")??"";
  const row=await db().prepare(`SELECT title,description,baseline_id FROM changes WHERE workspace_id=? AND project_id=? AND id=?`)
    .bind(...ctx.keys,id).first<{title:string;description:string;baseline_id:string|null}>();
  if(!row)throw new ApiError(404,"Request unavailable.");
  return {...ctx,id,row,filter:[...ctx.keys,id] as const};
}

export async function GET(request:Request){
  try {
    const {filter,params}=await scope(request);
    const selected=params.get("run");
    const results=await db().batch([
      db().prepare(`SELECT id,sequence,created_at FROM analysis_runs WHERE workspace_id=? AND project_id=? AND change_id=?
        ORDER BY sequence DESC LIMIT 50`).bind(...filter),
      db().prepare(`SELECT a.sequence,a.result,a.actor,a.created_at,r.decisions,r.actor AS reviewed_by,r.created_at AS reviewed_at
        FROM analysis_runs a LEFT JOIN analysis_reviews r ON a.id=r.analysis_id
        WHERE a.workspace_id=? AND a.project_id=? AND a.change_id=? ${selected?"AND a.id=?":""}
        ORDER BY a.sequence DESC LIMIT 1`).bind(...filter,...(selected?[selected]:[])),
    ]);
    const run=results[1].results[0] as {result:string;decisions:string|null}|undefined;
    if(selected&&!run)throw new ApiError(404,"Analysis unavailable.");
    if(!run)return json({history:[],entry:null,provider:!!provider()});
    const {result,decisions,...meta}=run;
    return json({history:results[0].results,provider:!!provider(),
      entry:{...meta,result:JSON.parse(result),review:decisions?JSON.parse(decisions):null}});
  }catch(error){return failure(error);}
}

export async function POST(request:Request){
  try{
    const start=Date.now();
    const {w,u,row,id,keys,filter}=await scope(request);
    requireRole(w.role,["owner","editor","reviewer"]);
    const input=create.parse(await body(request));
    const manual=input.mode==="manual";
    if(manual)requireRole(w.role,["owner","reviewer"]);
    if(!manual&&!row.baseline_id)throw new ApiError(409,"No published baseline was linked. Use manual review.");
    if(input.semantic&&input.semantic.length!==input.items.length)throw new ApiError(400,"Invalid retrieval input.");
    const latest=await db().prepare(`SELECT max(sequence) AS seq FROM analysis_runs WHERE workspace_id=? AND project_id=? AND change_id=?`)
      .bind(...filter).first<{seq:number|null}>();
    if((latest?.seq??0)!==input.sequence)throw new ApiError(409,"Another analysis was saved. Refresh first.");
    let snapshot:Snapshot={terms:[],retired:[],ignored:[]};
    if(!manual){
      const baseline=await db().prepare(`SELECT decisions FROM baseline_versions
        WHERE workspace_id=? AND project_id=? AND id=? AND published_at IS NOT NULL`)
        .bind(...keys,row.baseline_id).first<{decisions:string}>();
      if(!baseline)throw new ApiError(409,"The linked baseline is unavailable.");
      snapshot=JSON.parse(baseline.decisions);
    }
    const ranks=input.items.map((item,i)=>{
      const semantic=[...(input.semantic?.[i]??[])].sort((a,b)=>b.score-a.score);
      return fuse(bm25(snapshot.terms,item),semantic).slice(0,6);
    });
    const ids=[...new Set(ranks.flat().map(c=>c.id))];
    const evidence=ids.length?await verifyEvidence(keys,row.baseline_id!,ids):[];
    let findings=input.items.map((item,i)=>classify(item,ranks[i].map(c=>evidence.find(e=>e.id===c.id)!),input.semantic?.[i]));
    let model=manual?"none":"reviewed-term-rules-v2";
    let usage:Usage|undefined;
    const analysisId=crypto.randomUUID();
    let billingId:string|undefined;
    if(input.mode==="provider"){
      const binding=provider();
      if(!binding)throw new ApiError(503,"Model service unavailable. Choose local or manual review.");
      const reservation=await reserve(w.id,u.userId,id,input.sequence+1);
      billingId=reservation.id;
      try {
        const prediction=await classifyWithModel(binding,findings,evidence,request.signal,reservation);
        findings=prediction.findings;model=prediction.model;usage=prediction.usage;
        request.signal.throwIfAborted();
        if((usage?.cost_micros??0)>reservation.cost)throw Error("Provider exceeded configured ceiling");
      } catch {
        await db().batch([settle(billingId,request.signal.aborted?"cancelled":"failed",undefined,usage)]);
        throw new ApiError(503,"Model unavailable or output invalid. Choose local or manual review.");
      }
    }
    const unique=(key:"supporting_evidence"|"conflicting_evidence"|"applicable_constraints"|"retrieval_candidates"|"unresolved_questions"|"missing_information")=>
      [...new Set(findings.flatMap(item=>item[key]))];
    const result:Analysis={
      original_request:row.description,language_hint:languageHint(row.description),
      supporting_evidence:unique("supporting_evidence"),conflicting_evidence:unique("conflicting_evidence"),
      applicable_constraints:unique("applicable_constraints"),retrieval_candidates:unique("retrieval_candidates"),
      unresolved_questions:unique("unresolved_questions"),missing_information:unique("missing_information"),
      concise_evidence_based_rationale:[...new Set(findings.map(f=>f.concise_evidence_based_rationale))].join(" "),
      analysis_id:analysisId,usage_id:billingId,provider_usage:usage,baseline_version_id:row.baseline_id,request_summary:row.title,
      mode:input.mode,request_items:input.items,overall_classification:overall(findings.map(f=>f.classification)),
      per_item_classification:findings,evidence,confidence_score:null,
      confidence_status:manual?"unavailable":"uncalibrated",requires_human_review:true,
      model_provider:input.mode==="provider"?"private binding":input.mode,
      model_identifier:model,prompt_version:input.mode==="provider"?"scope-v1":null,
      retrieval_version:manual?"none":input.semantic?algorithm:"bm25-v1",
      latency_ms:Date.now()-start,estimated_inference_cost:input.mode==="provider"?null:0,
    };
    const saved=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO analysis_runs(id,workspace_id,project_id,change_id,baseline_id,sequence,result,actor,created_at)
        VALUES(?,?,?,?,?,?,?,?,?)`).bind(result.analysis_id,...filter,row.baseline_id,input.sequence+1,
          JSON.stringify(result),u.email,new Date().toISOString()),
      record(w.id,id,manual?"Manual scope review started":"Scope analysis recorded",u.email,
        "Run "+result.analysis_id+" · "+model+" · "+(row.baseline_id??"no linked baseline")),
      ...(billingId?[settle(billingId,"completed",model,usage)]:[]),
    ]);
    if(!saved[0].meta.changes)throw new ApiError(409,"Another analysis was saved. Refresh first.");
    return json(result,201);
  } catch(error){return failure(error);}
}

export async function PATCH(request:Request){
  try {
    const {w,u,id,filter}=await scope(request);
    requireRole(w.role,["owner","reviewer"]);
    const input=decision.parse(await body(request));
    const latest=await db().prepare(`SELECT id,result FROM analysis_runs WHERE workspace_id=? AND project_id=? AND change_id=?
      ORDER BY sequence DESC LIMIT 1`).bind(...filter).first<{id:string;result:string}>();
    if(!latest||latest.id!==input.id)throw new ApiError(409,"Only the latest analysis can be reviewed.");
    const run:Analysis=JSON.parse(latest.result);
    const same=run.per_item_classification.every((f,i)=>f.classification===input.labels[i]);
    if(input.labels.length!==run.request_items.length||
      (input.action==="manual")!==(run.mode==="manual")||
      (input.action==="confirm"&&!same)||(input.action==="correct"&&same)||
      (input.action==="clarify"&&!input.labels.some(v=>v==="insufficient_evidence"||v==="ambiguous")))
      throw new ApiError(400,"Choose a decision consistent with the reviewed items.");
    const review:Review={labels:input.labels,overall:overall(input.labels),note:input.note,action:input.action};
    const result=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO analysis_reviews(id,analysis_id,decisions,actor,created_at)
        SELECT ?,?,?,?,? WHERE ?=(SELECT id FROM analysis_runs WHERE workspace_id=? AND project_id=? AND change_id=?
          ORDER BY sequence DESC LIMIT 1)`).bind(crypto.randomUUID(),input.id,JSON.stringify(review),u.email,
          new Date().toISOString(),input.id,...filter),
      record(w.id,id,"Scope review recorded",u.email,input.id+" · "+review.action+" · "+review.overall),
    ]);
    if(!result[0].meta.changes)throw new ApiError(409,"Analysis changed or already reviewed.");
    return json(review,201);
  } catch(error){return failure(error);}
}
