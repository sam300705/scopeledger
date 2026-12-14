import { ApiError, authorize, db } from "@/lib/server";

export async function context(request:Request) {
  const params=new URL(request.url).searchParams;
  const {w,u}=await authorize(params.get("workspace")??"");
  const project=params.get("project")??"";
  const row=await db().prepare("SELECT id FROM projects WHERE workspace_id=? AND id=?")
    .bind(w.id,project).first();
  if(!row) throw new ApiError(404,"Project unavailable.");
  return {params,w,u,project,keys:[w.id,project] as const};
}

export function record(workspace:string,entity:string,action:string,actor:string,detail:string) {
  return db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
    SELECT ?,?,?,?,?,?,? WHERE changes()=1`)
    .bind(crypto.randomUUID(),workspace,entity,action,actor,detail,new Date().toISOString());
}
