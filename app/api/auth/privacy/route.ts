import {headers} from "next/headers";
import {z} from "zod";
import {ApiError,body,db,failure,identity,json} from "@/lib/server";
import {cookie,digest,lifetime,readCookie,sessionName} from "@/features/auth/session";

async function account(){
  const u=await identity();
  if(u.provider!=="oidc")throw new ApiError(403,"Manage your account with your host.");
  return u;
}

export async function GET(request:Request){
  try{
    const u=await account();
    const download=new URL(request.url).searchParams.get("download")==="1";
    const stamp=new Date().toISOString();
    const query=(sql:string)=>db().prepare(sql).bind(u.userId);
    const [profile,history,requests,roles,sessions,comments]=await db().batch([
      query("SELECT id,email,display_name,created_at FROM users WHERE id=?"),
      query("SELECT action,created_at FROM account_events WHERE user_id=? ORDER BY created_at DESC,rowid DESC"+(download?"":" LIMIT 20")),
      query("SELECT id,requested_at,cancelled_at FROM deletion_requests WHERE user_id=? ORDER BY requested_at DESC"),
      db().prepare(`SELECT name,'owner' role,archived_at FROM workspaces WHERE auth_mode='oidc' AND owner_id=?
        UNION ALL SELECT w.name,m.role,w.archived_at FROM members m JOIN workspaces w ON w.id=m.workspace_id
        WHERE m.principal=? AND w.auth_mode='oidc'`).bind(u.userId,u.userId),
      query("SELECT expires_at FROM sessions WHERE user_id=? ORDER BY expires_at"),
      query("SELECT action,message,created_at FROM proposal_responses WHERE recipient=? ORDER BY created_at"),
      db().prepare("INSERT INTO account_events(id,user_id,action,created_at) VALUES(?,?,?,?)")
        .bind(crypto.randomUUID(),u.userId,download?"Personal export requested":"Account data accessed",stamp),
    ]);
    const response=json({generated:stamp,profile:profile.results[0],history:history.results,
      deletionRequests:requests.results,roles:roles.results,sessions:sessions.results,responses:comments.results});
    if(download)response.headers.set("Content-Disposition",'attachment; filename="scopeledger-personal.json"');
    return response;
  }catch(error){return failure(error);}
}

const confirmation=z.object({requestId:z.string().uuid(),email:z.string().trim().toLowerCase(),confirm:z.literal("DELETE")}).strict();
export async function DELETE(request:Request){
  try{
    const u=await account();
    const v=confirmation.parse(await body(request));
    if(v.email!==u.email)throw new ApiError(400,"Confirm your current verified email.");
    const token=readCookie((await headers()).get("cookie"),sessionName);
    if(!token)throw new ApiError(401,"Sign in again.");
    const now=new Date().toISOString();
    const [closed,check]=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO closed_accounts(user_id,request_id,closed_at)
        SELECT u.id,r.id,? FROM users u JOIN deletion_requests r ON r.user_id=u.id
        JOIN sessions s ON s.user_id=u.id
        WHERE u.id=? AND u.email=? AND r.id=? AND r.cancelled_at IS NULL
        AND s.digest=? AND s.expires_at>?
        AND NOT EXISTS(SELECT 1 FROM workspaces WHERE owner_id=u.id AND auth_mode='oidc')
        AND NOT EXISTS(SELECT 1 FROM members WHERE principal=u.id)
        AND NOT EXISTS(SELECT 1 FROM client_contacts WHERE principal=u.id)
        AND NOT EXISTS(SELECT 1 FROM proposal_issues i JOIN changes c ON c.id=i.change_id
          JOIN project_holds h ON h.project_id=c.project_id AND h.active=1
          WHERE i.recipient=u.id OR i.issuer=u.id OR i.revoked_by=u.id)`)
        .bind(now,u.userId,u.email,v.requestId,await digest(token),Date.now()+(lifetime-600)*1000),
      db().prepare(`SELECT id FROM users WHERE id=? AND issuer='closed' AND display_name IS NULL
        AND subject=id AND email='closed-'||id||'@invalid.invalid'
        AND NOT EXISTS(SELECT 1 FROM sessions WHERE user_id=users.id)`).bind(u.userId)
    ]);
    if(!closed.meta.changes)throw new ApiError(409,"Sign in again within ten minutes and resolve ownership, membership, contact bindings or preservation holds before closing.");
    if(!check.results.length)throw new ApiError(503,"Closure could not be verified.");
    const response=json({requestId:v.requestId,closedAt:now,verified:true});
    response.headers.set("Set-Cookie",cookie(sessionName,"",0));
    return response;
  }catch(error){return failure(error);}
}
