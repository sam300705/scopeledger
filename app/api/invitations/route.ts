import { z } from "zod";
import { ApiError, authorize, body, db, failure, identity, json, realm, requireRole } from "@/lib/server";
import { memberInput } from "@/lib/domain";

const decision = z.object({id:z.string().uuid(), action:z.enum(["accept","decline","revoke"])}).strict();

export async function GET(request: Request) {
  try {
    const workspace = new URL(request.url).searchParams.get("workspace");
    if (workspace !== null) {
      const {w} = await authorize(workspace);
      requireRole(w.role,["owner"]);
      const result = await db().prepare(`SELECT id,email,role,expires_at FROM organization_invites
        WHERE workspace_id=? AND expires_at>? ORDER BY created_at DESC LIMIT 100`)
        .bind(workspace,Date.now()).all();
      return json(result.results);
    }
    const u = await identity();
    const result = await db().prepare(`SELECT i.id,i.role,i.expires_at,w.name,w.demo
      FROM organization_invites i JOIN workspaces w ON w.id=i.workspace_id
      WHERE w.archived_at IS NULL AND w.auth_mode=? AND i.email=? AND i.expires_at>? ORDER BY i.created_at DESC LIMIT 100`)
      .bind(realm(u),u.email,Date.now()).all();
    return json(result.results);
  } catch(error) {return failure(error);}
}

export async function POST(request:Request) {
  try {
    const {w,u} = await authorize(new URL(request.url).searchParams.get("workspace")??"");
    requireRole(w.role,["owner"]);
    const {email,role} = memberInput.parse(await body(request));
    if (email===u.email) throw new ApiError(400,"You already own this organization.");
    const now = Date.now();
    const id = crypto.randomUUID();
    const result = await db().batch([
      db().prepare("DELETE FROM organization_invites WHERE workspace_id=? AND expires_at<=?").bind(w.id,now),
      db().prepare(`INSERT INTO organization_invites(id,workspace_id,email,role,created_at,expires_at,inviter)
        SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM members WHERE workspace_id=? AND email=?)
        AND (SELECT count(*) FROM organization_invites WHERE workspace_id=?) < 100
        ON CONFLICT(workspace_id,email) DO NOTHING`)
        .bind(id,w.id,email,role,new Date(now).toISOString(),now+7*86400000,u.userId,w.id,email,w.id),
      event(w.id,id,"Invitation created",u.email,email+" · "+role),
    ]);
    if (!result[1].meta.changes) throw new ApiError(409,"Already a member, invitation pending, or 100 invitations outstanding.");
    return json({id},201);
  } catch(error) {return failure(error);}
}

// Use only immediately after the conditional write in the same transaction.
function event(workspace:string,id:string,action:string,actor:string,detail:string) {
  return db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
    SELECT ?,?,?,?,?,?,? WHERE changes()=1`)
    .bind(crypto.randomUUID(),workspace,id,action,actor,detail,new Date().toISOString());
}

export async function PATCH(request:Request) {
  try {
    const {id,action} = decision.parse(await body(request));
    const u = await identity();
    const invite = await db().prepare(`SELECT i.* FROM organization_invites i JOIN workspaces w ON w.id=i.workspace_id
      WHERE i.id=? AND w.archived_at IS NULL AND w.auth_mode=? AND i.expires_at>?`).bind(id,realm(u),Date.now())
      .first<{workspace_id:string;email:string;role:string}>();
    if (!invite) throw new ApiError(404,"Invitation unavailable.");
    const workspace = invite.workspace_id;
    if (action==="revoke") {
      const {w}=await authorize(workspace);
      requireRole(w.role,["owner"]);
    } else if (invite.email!==u.email) throw new ApiError(404,"Invitation unavailable.");
    const accept = action==="accept";
    const result = await db().batch([
      ...(accept ? [db().prepare(`INSERT OR IGNORE INTO members(id,workspace_id,email,role,created_at,principal)
        SELECT ?,workspace_id,email,role,?,? FROM organization_invites WHERE id=? AND email=? AND expires_at>?`)
        .bind(crypto.randomUUID(),new Date().toISOString(),u.provider==="oidc"?u.userId:null,id,u.email,Date.now())] : []),
      db().prepare("DELETE FROM organization_invites WHERE id=?"+(accept?" AND changes()=1":"")).bind(id),
      event(workspace,id,accept?"Invitation accepted":action==="revoke"?"Invitation revoked":"Invitation declined",
        u.email,invite.email+" · "+invite.role),
    ]);
    if (!result[0].meta.changes) throw new ApiError(409,"Invitation no longer available.");
    return json({workspace:accept?workspace:undefined});
  } catch(error) {return failure(error);}
}
