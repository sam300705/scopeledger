import {z} from "zod";
import {ApiError,body,db,failure,json,requireRole} from "@/lib/server";
import {context,record} from "@/features/contracts/access";
import {estimateInput,calculate,type Estimate} from "@/features/commercial/pricing";

async function scope(request:Request){
  const ctx=await context(request);
  requireRole(ctx.w.role,["owner","editor"]);
  const change=ctx.params.get("change")??"";
  const filter=[...ctx.keys,change] as const;
  const row=await db().prepare(`SELECT c.status,c.baseline_id,p.budget,p.archived_at FROM changes c
    JOIN projects p ON p.id=c.project_id AND p.workspace_id=c.workspace_id
    WHERE c.workspace_id=? AND c.project_id=? AND c.id=?`).bind(...filter)
    .first<{status:string;baseline_id:string|null;budget:number;archived_at:string|null}>();
  if(!row)throw new ApiError(404,"Change request unavailable.");
  return {...ctx,filter,change,row};
}

export async function GET(request:Request){
  try{
    const {filter,row,w,params}=await scope(request);
    const selected=params.get("id");
    const [history,snapshot]=await db().batch<Record<string,unknown>>([
      db().prepare(`SELECT id,sequence,created_at,json_extract(snapshot,'$.input.scenario') AS scenario,
        json_extract(snapshot,'$.totals.total') AS total FROM estimates WHERE workspace_id=? AND project_id=? AND change_id=?
        ORDER BY sequence DESC LIMIT 100`).bind(...filter),
      db().prepare(`SELECT id,sequence,currency,review_id,baseline_id,snapshot,created_at FROM estimates
        WHERE workspace_id=? AND project_id=? AND change_id=? ${selected?"AND id=?":""}
        ORDER BY sequence DESC LIMIT 1`).bind(...filter,...(selected?[selected]:[])),
    ]);
    const latest=snapshot.results[0];
    if(selected&&!latest)throw new ApiError(404,"Estimate unavailable.");
    return json({budget:row.budget,currency:w.currency,editable:row.status==="pending"&&!row.archived_at,
      history:history.results,entry:latest?{...latest,snapshot:JSON.parse(String(latest.snapshot))}:null});
  }catch(error){return failure(error);}
}

const save=z.object({sequence:z.number().int().nonnegative(),input:estimateInput}).strict();

export async function POST(request:Request){
  try{
    const {w,u,filter,change,row}=await scope(request);
    const {sequence,input}=save.parse(await body(request));
    let totals;
    try{totals=calculate(input,row.budget);}catch{throw new ApiError(400,"Check the estimate total and absorbed amount.");}
    const id=crypto.randomUUID(),now=new Date().toISOString();
    const snapshot:Estimate["snapshot"]={input,totals};
    const [created]=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO estimates(id,workspace_id,project_id,change_id,baseline_id,review_id,sequence,currency,snapshot,actor,created_at)
        SELECT ?,c.workspace_id,c.project_id,c.id,c.baseline_id,
          (SELECT r.id FROM analysis_runs a LEFT JOIN analysis_reviews r ON r.analysis_id=a.id
           WHERE a.change_id=c.id ORDER BY a.sequence DESC LIMIT 1),?,?,?,?,?
        FROM changes c JOIN projects p ON p.id=c.project_id AND p.workspace_id=c.workspace_id
        WHERE c.workspace_id=? AND c.project_id=? AND c.id=? AND c.status='pending' AND p.archived_at IS NULL
        AND coalesce((SELECT max(sequence) FROM estimates WHERE change_id=c.id),0)=?`)
        .bind(id,sequence+1,w.currency,JSON.stringify(snapshot),u.email,now,...filter,sequence),
      record(w.id,change,"Estimate saved",u.email,"Version "+(sequence+1)+" · "+input.scenario),
    ]);
    if(!created.meta.changes)throw new ApiError(409,"Refresh the latest version and check that this request is still pending.");
    return json({id,sequence:sequence+1,snapshot},201);
  }catch(error){return failure(error);}
}
