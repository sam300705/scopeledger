import { z } from "zod";
import { boundary, pageLimit, pageResult } from "@/lib/pagination";
import { authorize,requireRole,db,body,json,failure,audit,ApiError } from "@/lib/server";
import { memberInput } from "@/lib/domain";
const transfer=memberInput.pick({email:true}).extend({id:z.string().uuid()});
export async function POST(request:Request){try{const wid=new URL(request.url).searchParams.get("workspace")||"";const {w,u}=await authorize(wid);requireRole(w.role,["owner"]);const v=memberInput.parse(await body(request));if(v.email===u.email)throw new ApiError(400,"The workspace owner already has full access.");if (u.provider==="oidc") {
  const updated = await db().batch([
    db().prepare("UPDATE members SET role=? WHERE workspace_id=? AND email=? AND principal IS NOT NULL")
      .bind(v.role,wid,v.email),
    db().prepare("INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at) SELECT ?,?,?,?,?,?,? WHERE changes()=1")
      .bind(crypto.randomUUID(),wid,wid,"Role changed",u.email,v.email+": "+v.role,new Date().toISOString()),
  ]);
  if (!updated[0].meta.changes) throw new ApiError(404,"Invite this person first.");
  return json({ok:true});
}
await db().batch([db().prepare("INSERT INTO members(id,workspace_id,email,role,created_at) VALUES(?,?,?,?,?) ON CONFLICT(workspace_id,email) DO UPDATE SET role=excluded.role").bind(crypto.randomUUID(),wid,v.email,v.role,new Date().toISOString()),audit(wid,wid,"Team access updated",u.email,v.email+": "+v.role)]);return json({ok:true});}catch(e){return failure(e);}}
export async function DELETE(request:Request){try{const wid=new URL(request.url).searchParams.get("workspace")||"";const {w,u}=await authorize(wid);requireRole(w.role,["owner"]);const v=memberInput.pick({email:true}).parse(await body(request));await db().batch([db().prepare("DELETE FROM members WHERE workspace_id=? AND email=?").bind(wid,v.email),audit(wid,wid,"Team access removed",u.email,v.email)]);return json({ok:true});}catch(e){return failure(e);}}

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const workspace = params.get("workspace") ?? "";
    await authorize(workspace);
    const limit = pageLimit(params);
    const cursor = params.get("cursor");
    const values = cursor === null ? [] : boundary(cursor);
    const rows = await db().prepare(
      `SELECT id,email,role,created_at FROM members WHERE workspace_id=?
       ${values.length ? "AND (created_at,id) < (?,?)" : ""}
       ORDER BY created_at DESC,id DESC LIMIT ?`
    ).bind(workspace,...values,limit+1).all<{id:string; created_at:string; role:string; email:string}>();
    return json(pageResult(rows.results,limit));
  } catch (error) {
    return failure(error);
  }
}

// The owner lives on workspaces. Exchange that seat with an accepted OIDC
// membership in one transaction so the organization always has one owner.
export async function PATCH(request:Request){
  try {
    const {w,u}=await authorize(new URL(request.url).searchParams.get("workspace")??"");
    requireRole(w.role,["owner"]);
    if(u.provider!=="oidc")throw new ApiError(403,"Transfer requires independent accounts.");
    const {id,email}=transfer.parse(await body(request));
    const now=new Date().toISOString();
    const result=await db().batch([
      db().prepare(`UPDATE workspaces SET owner_id=(SELECT principal FROM members WHERE id=?)
        WHERE id=? AND owner_id=? AND auth_mode='oidc'
        AND EXISTS (SELECT 1 FROM members m JOIN users a ON a.id=m.principal
          WHERE m.id=? AND m.workspace_id=workspaces.id AND m.email=? AND a.email=m.email
          AND m.principal<>workspaces.owner_id AND
          (SELECT count(*) FROM workspaces x WHERE x.owner_id=m.principal AND x.auth_mode='oidc')<20)
        AND NOT EXISTS (SELECT 1 FROM members WHERE workspace_id=? AND (email=? OR principal=?))`)
        .bind(id,w.id,u.userId,id,email,w.id,u.email,u.userId),
      db().prepare("DELETE FROM members WHERE id=? AND workspace_id=? AND changes()=1").bind(id,w.id),
      db().prepare(`INSERT INTO members(id,workspace_id,email,role,created_at,principal)
        SELECT ?,?,?,'editor',?,? WHERE changes()=1`)
        .bind(crypto.randomUUID(),w.id,u.email,now,u.userId),
      db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
        SELECT ?,?,?,'Ownership transferred',?,?,? WHERE changes()=1`)
        .bind(crypto.randomUUID(),w.id,w.id,u.email,email,now),
    ]);
    if(!result[0].meta.changes)throw new ApiError(409,"Check membership, verified addresses and ownership limits before transferring.");
    return json({ok:true});
  }catch(error){return failure(error);}
}
