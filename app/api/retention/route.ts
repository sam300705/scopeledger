import {z} from "zod";
import {ApiError,authorize,body,db,failure,json,requireRole} from "@/lib/server";
import {record} from "@/features/contracts/access";

async function scope(request:Request){
  const ctx=await authorize(new URL(request.url).searchParams.get("workspace")??"");
  requireRole(ctx.w.role,["owner"]);
  return ctx;
}

export async function GET(request:Request){
  try{
    const {w}=await scope(request);
    const [policy,counts]=await db().batch([
      db().prepare("SELECT days,revision FROM source_retention WHERE workspace_id=?").bind(w.id),
      db().prepare(`SELECT
        (SELECT count(*) FROM retired_sources WHERE workspace_id=?) removed,
        (SELECT count(*) FROM object_cleanup WHERE workspace_id=?) pending,
        (SELECT count(*) FROM project_holds WHERE workspace_id=? AND active=1) holds`).bind(w.id,w.id,w.id)
    ]);
    return json({...counts.results[0] as object,...(policy.results[0]??{days:0,revision:0})});
  }catch(error){return failure(error);}
}

const policy=z.object({days:z.number().int().min(0).max(3650),revision:z.number().int().nonnegative()}).strict();
export async function PATCH(request:Request){
  try{
    const {w,u}=await scope(request);
    const {days,revision}=policy.parse(await body(request));
    const [result]=await db().batch([
      db().prepare(`INSERT INTO source_retention(workspace_id,days,revision,updated_at)
        SELECT id,?,?,? FROM workspaces WHERE id=? AND owner_id=? AND archived_at IS NULL
        AND coalesce((SELECT revision FROM source_retention WHERE workspace_id=workspaces.id),0)=?
        ON CONFLICT(workspace_id) DO UPDATE SET days=excluded.days,revision=excluded.revision,updated_at=excluded.updated_at`)
        .bind(days,revision+1,new Date().toISOString(),w.id,u.userId,revision),
      record(w.id,w.id,"Privacy retention updated",u.email,"Source retention minimum "+days+" days")
    ]);
    if(!result.meta.changes)throw new ApiError(409,"Refresh the current policy before saving.");
    return GET(request);
  }catch(error){return failure(error);}
}
