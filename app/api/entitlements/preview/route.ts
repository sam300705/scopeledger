import {z} from "zod";
import {calendarDay} from "@/lib/calendar";
import {context} from "@/features/contracts/access";
import type {Snapshot} from "@/features/contracts/model";
import {verifyEvidence} from "@/features/retrieval/verify";
import {instant,preview,unknown} from "@/features/entitlements/preview";
import {example,scope} from "@/features/entitlements/example";
import {ApiError,body,db,failure,json,requireRole} from "@/lib/server";

const cutoff=z.string().refine(instant);
const input=z.object({mode:z.enum(["request","example"]),effective:cutoff,known:cutoff,
  demand:z.number().int().positive().safe()}).strict();

// POST keeps the reviewer inputs out of URLs. No reservations or audit writes.
export async function POST(request:Request){
  try{
    const {keys,params,w}=await context(request);
    requireRole(w.role,["owner","reviewer"]);
    const change=params.get("change")??"";
    const row=await db().prepare(`SELECT c.baseline_id,b.effective_date,b.published_at,b.decisions
      FROM changes c LEFT JOIN baseline_versions b ON b.id=c.baseline_id
        AND b.workspace_id=c.workspace_id AND b.project_id=c.project_id
      WHERE c.workspace_id=? AND c.project_id=? AND c.id=?`)
      .bind(...keys,change).first<{baseline_id:string|null;effective_date:string|null;
        published_at:string|null;decisions:string|null}>();
    if(!row)throw new ApiError(404,"Request unavailable.");
    const {mode,...q}=input.parse(await body(request));
    if(mode==="example")return json({mode,...q,result:preview(scope,q,example(q)),clauses:[]});

    const unavailable=(reason:string)=>json({mode,...q,result:unknown(reason),clauses:[]});
    if(!row.baseline_id||!row.published_at||!row.decisions||!row.effective_date)
      return unavailable("No published baseline is pinned to this request.");
    if(!instant(row.published_at)||row.published_at>q.known||row.effective_date>calendarDay(w.timezone,new Date(q.effective)))
      return unavailable("The pinned version was not available at these cutoffs.");
    const snapshot:Snapshot=JSON.parse(row.decisions);
    const ids=snapshot.terms.filter(t=>["Revision limit","Quantity limit","Exclusion","Warranty","Maintenance"]
      .includes(t.category)).map(t=>t.id);
    try{
      const verified=await verifyEvidence(keys,row.baseline_id,ids);
      const clauses=verified.map(t=>({id:t.id,anchor:t.anchor,text:t.text,category:t.category,
        source:t.source,filename:t.file.filename,digest:t.file.sha256}));
      // Published text alone never attests to prior consumption or completeness.
      return json({mode,...q,baseline:row.baseline_id,clauses,
        result:unknown("No reviewed counting rule and complete usage history. Verify prior use and reservations manually.")});
    }catch(error){
      if(error instanceof ApiError && (error.status===404||error.status===409))
        return unavailable("The pinned source evidence cannot be verified.");
      throw error;
    }
  }catch(error){return failure(error);}
}
