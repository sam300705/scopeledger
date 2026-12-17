import {z} from "zod";
import {ApiError,body,db,failure,json,requireRole} from "@/lib/server";
import {context,record} from "@/features/contracts/access";

export async function GET(request:Request){
  try{
    const {w,keys}=await context(request);
    requireRole(w.role,["owner"]);
    const row=await db().prepare("SELECT active,revision,reason,updated_at FROM project_holds WHERE workspace_id=? AND project_id=?")
      .bind(...keys).first();
    return json(row??{active:0,revision:0,reason:""});
  }catch(error){return failure(error);}
}

const input=z.object({revision:z.number().int().nonnegative(),active:z.boolean(),reason:z.string().trim().min(5).max(300)}).strict();
export async function PATCH(request:Request){
  try{
    const {w,u,keys,project}=await context(request);
    requireRole(w.role,["owner"]);
    const v=input.parse(await body(request));
    const now=new Date().toISOString();
    const [saved]=await db().batch([
      db().prepare(`INSERT INTO project_holds(workspace_id,project_id,active,revision,reason,actor,updated_at)
        SELECT ?,?,?,?, ?,?,? WHERE (?=0 AND ?=1) OR EXISTS(
          SELECT 1 FROM project_holds WHERE workspace_id=? AND project_id=? AND revision=? AND active<>?)
        ON CONFLICT(project_id) DO UPDATE SET revision=excluded.revision,active=excluded.active,
          reason=excluded.reason,actor=excluded.actor,updated_at=excluded.updated_at
        WHERE project_holds.revision=? AND project_holds.active<>excluded.active`)
        .bind(...keys,Number(v.active),v.revision+1,v.reason,u.email,now,v.revision,Number(v.active),...keys,v.revision,Number(v.active),v.revision),
      record(w.id,project,v.active?"Legal hold applied":"Legal hold released",u.email,"Revision "+(v.revision+1))
    ]);
    if(!saved.meta.changes)throw new ApiError(409,"Hold state changed. Refresh before trying again.");
    return json({active:Number(v.active),revision:v.revision+1,reason:v.reason,updated_at:now});
  }catch(error){return failure(error);}
}
