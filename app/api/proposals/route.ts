import {z} from "zod";
import {body,db,failure,json,requireRole,ApiError} from "@/lib/server";
import {context,record} from "@/features/contracts/access";
import {calendarDay} from "@/lib/calendar";
import {draft,terms,type Source} from "@/features/proposals/domain";

async function scope(request:Request){
  const ctx=await context(request);
  requireRole(ctx.w.role,["owner","editor"]);
  const change=ctx.params.get("change")??"";
  return {...ctx,change,filter:[...ctx.keys,change] as const};
}

export async function GET(request:Request){
  try{
    const {filter,params}=await scope(request);
    const id=params.get("id");
    const [history,selected]=await db().batch<{id:string;sequence:number;snapshot:string}>([
      db().prepare(`SELECT id,sequence FROM proposals WHERE workspace_id=? AND project_id=? AND change_id=?
        ORDER BY sequence DESC`).bind(...filter),
      db().prepare(`SELECT snapshot FROM proposals WHERE workspace_id=? AND project_id=? AND change_id=?
        ${id?"AND id=?":""} ORDER BY sequence DESC LIMIT 1`).bind(...filter,...(id?[id]:[]))
    ]);
    if(id&&!selected.results.length)throw new ApiError(404,"Draft unavailable.");
    return json({history:history.results,entry:selected.results.length?JSON.parse(selected.results[0].snapshot):null});
  }catch(error){return failure(error);}
}

const input=z.object({sequence:z.number().int().nonnegative(),estimate:z.string().uuid(),details:terms}).strict();
export async function POST(request:Request){
  try{
    const {w,u,filter,change}=await scope(request);
    const {sequence,estimate,details}=input.parse(await body(request));
    if(details.expires<=calendarDay(w.timezone))throw new ApiError(400,"Choose a future expiry date.");
    const source=await db().prepare(`SELECT w.name agency,w.brand,w.monogram,p.name project,p.client,c.description request,
      json_extract(r.decisions,'$.overall') classification,e.snapshot,e.currency,p.revision
      FROM estimates e JOIN workspaces w ON w.id=e.workspace_id AND w.currency=e.currency
      JOIN projects p ON p.id=e.project_id AND p.workspace_id=w.id
      JOIN changes c ON c.id=e.change_id AND c.project_id=p.id AND c.workspace_id=w.id
      JOIN analysis_reviews r ON r.id=e.review_id
      WHERE e.workspace_id=? AND e.project_id=? AND e.change_id=? AND e.id=?`)
      .bind(...filter,estimate).first<Source&{snapshot:string;revision:number}>();
    if(!source)throw new ApiError(409,"Save an estimate linked to a human review first.");
    const id=crypto.randomUUID(),now=new Date().toISOString();
    const entry=draft(source,details,JSON.parse(source.snapshot),sequence+1,id,now);
    const [saved]=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO proposals(id,workspace_id,project_id,change_id,estimate_id,sequence,snapshot,actor,created_at)
        SELECT ?,e.workspace_id,e.project_id,e.change_id,e.id,?,?,?,? FROM estimates e
        JOIN changes c ON c.id=e.change_id JOIN projects p ON p.id=e.project_id
        JOIN analysis_reviews r ON r.id=e.review_id
        WHERE e.workspace_id=? AND e.project_id=? AND e.change_id=? AND e.id=?
        AND c.status='pending' AND p.archived_at IS NULL AND p.revision=?
        AND r.analysis_id=(SELECT id FROM analysis_runs WHERE change_id=c.id ORDER BY sequence DESC LIMIT 1)
        AND coalesce((SELECT max(sequence) FROM proposals WHERE change_id=c.id),0)=?`)
        .bind(id,entry.version,JSON.stringify(entry),u.email,now,...filter,estimate,source.revision,sequence),
      record(w.id,change,"Proposal draft saved",u.email,"Version "+entry.version)
    ]);
    if(!saved.meta.changes)throw new ApiError(409,"Check the latest review, project and draft version.");
    return json(entry,201);
  }catch(error){return failure(error);}
}
