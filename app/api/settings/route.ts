import {z} from "zod";
import {workspaceInput} from "@/lib/domain";
import {ApiError,body,db,failure,identity,json,realm} from "@/lib/server";

const key=z.object({id:z.string().uuid(),version:z.number().int().nonnegative()});
const input=z.discriminatedUnion("action",[
  key.extend({action:z.literal("archive")}).strict(),
  key.extend({action:z.literal("restore")}).strict(),
  key.extend({
    action:z.literal("edit"), ...workspaceInput.pick({name:true,currency:true}).shape,
    timezone:z.string().trim().min(1).max(80).refine(timeZone=>{
      try { new Intl.DateTimeFormat("en",{timeZone}); return true; }
      catch { return false; }
    },"Enter a valid time zone"),
    brand:z.string().regex(/^#[a-f0-9]{6}$/i),
    monogram:z.string().trim().max(4),
  }).strict()
]);

export async function GET(){
  try{
    const u=await identity();
    const rows=await db().prepare(`SELECT id,name,settings_version FROM workspaces
      WHERE owner_id=? AND auth_mode=? AND archived_at IS NOT NULL ORDER BY archived_at DESC`)
      .bind(u.userId,realm(u)).all();
    return json(rows.results);
  }catch(e){return failure(e);}
}

export async function PATCH(request:Request){
  try{
    const u=await identity();
    const v=input.parse(await body(request));
    const now=new Date().toISOString();
    const where=" WHERE id=? AND owner_id=? AND auth_mode=? AND settings_version=?";
    const args=[v.id,u.userId,realm(u),v.version];
    const update="UPDATE workspaces SET settings_version=settings_version+1,";
    const statement=v.action==="edit"?
      db().prepare(update+"name=?,currency=?,timezone=?,brand=?,monogram=?"+where+
        " AND archived_at IS NULL AND (currency=? OR NOT EXISTS (SELECT 1 FROM projects WHERE workspace_id=workspaces.id))")
        .bind(v.name,v.currency,v.timezone,v.brand,v.monogram,...args,v.currency):
      db().prepare(update+"archived_at=?"+where+" AND archived_at IS "+(v.action==="restore"?"NOT NULL":"NULL"))
        .bind(v.action==="archive"?now:null,...args);
    const action={edit:"Organization updated",archive:"Organization archived",restore:"Organization restored"}[v.action];
    const result=await db().batch([
      statement,
      db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
        SELECT ?,?,?,?,?,?,? WHERE changes()=1`)
        .bind(crypto.randomUUID(),v.id,v.id,action,u.email,"Settings revision "+(v.version+1),now),
      ...(v.action==="archive"?[db().prepare("DELETE FROM organization_invites WHERE workspace_id=? AND changes()=1").bind(v.id)]:[])
    ]);
    if(!result[0].meta.changes)throw new ApiError(409,"Check ownership and refresh settings. Currency is locked once a project exists.");
    return json({id:v.id});
  }catch(e){return failure(e);}
}

const closure=key.extend({name:z.string().min(1),confirm:z.literal("DELETE")}).strict();
export async function DELETE(request:Request){
  try{
    const u=await identity();
    const v=closure.parse(await body(request));
    const now=new Date().toISOString();
    const [closed]=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO closed_organizations(workspace_id,closed_at)
        SELECT w.id,? FROM workspaces w WHERE w.id=? AND w.owner_id=? AND w.auth_mode=?
        AND w.archived_at IS NOT NULL AND w.settings_version=? AND w.name=?
        AND NOT EXISTS(SELECT 1 FROM projects WHERE workspace_id=w.id)
        AND NOT EXISTS(SELECT 1 FROM members WHERE workspace_id=w.id)
        AND NOT EXISTS(SELECT 1 FROM clients WHERE workspace_id=w.id)
        AND NOT EXISTS(SELECT 1 FROM organization_invites WHERE workspace_id=w.id)
        AND NOT EXISTS(SELECT 1 FROM object_cleanup WHERE workspace_id=w.id)
        AND NOT EXISTS(SELECT 1 FROM project_holds WHERE workspace_id=w.id AND active=1)`)
        .bind(now,v.id,u.userId,realm(u),v.version,v.name),
      db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
        SELECT ?,?,?,'Privacy organization closed',?,'Archived organization closed',? WHERE changes()=1`)
        .bind(crypto.randomUUID(),v.id,v.id,u.email,now)
    ]);
    if(!closed.meta.changes)throw new ApiError(409,"Only an empty archived organization with no members, projects, clients, holds or pending cleanup can close. Check the name and refresh.");
    return json({id:v.id,closedAt:now});
  }catch(error){return failure(error);}
}
