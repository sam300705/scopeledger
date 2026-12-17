import {z} from "zod";
import {ApiError,body,db,failure,identity,json} from "@/lib/server";

async function account(){
  const u=await identity();
  if(u.provider!=="oidc")throw new ApiError(403,"Manage your account through your host.");
  return u;
}

export async function GET(){
  try {
    const u=await account();
    const pending=await db().prepare("SELECT id,requested_at FROM deletion_requests WHERE user_id=? AND cancelled_at IS NULL")
      .bind(u.userId).first();
    return json({accountId:u.userId,name:u.displayName,email:u.email,pending});
  }catch(e){return failure(e);}
}

const change=z.discriminatedUnion("action",[
  z.object({action:z.literal("name"),name:z.string().trim().min(1).max(100)}).strict(),
  z.object({action:z.literal("request"),email:z.string().trim().toLowerCase()}).strict(),
  z.object({action:z.literal("cancel"),id:z.string().uuid()}).strict()
]);

export async function PATCH(request:Request){
  try{
    const u=await account();
    const v=change.parse(await body(request));
    if(v.action==="request"&&v.email!==u.email)throw new ApiError(400,"Confirm your verified email.");
    const now=new Date().toISOString();
    const statement=v.action==="name"?
      db().prepare("UPDATE users SET display_name=? WHERE id=?").bind(v.name,u.userId):
      v.action==="request"?
        db().prepare(`INSERT INTO deletion_requests(id,user_id,requested_at)
          SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM deletion_requests WHERE user_id=? AND cancelled_at IS NULL)`)
          .bind(crypto.randomUUID(),u.userId,now,u.userId):
        db().prepare("UPDATE deletion_requests SET cancelled_at=? WHERE id=? AND user_id=? AND cancelled_at IS NULL")
          .bind(now,v.id,u.userId);
    const [result]=await db().batch([statement,db().prepare("INSERT INTO account_events(id,user_id,action,created_at) SELECT ?,?,?,? WHERE changes()=1").bind(crypto.randomUUID(),u.userId,{name:"Profile updated",request:"Deletion requested",cancel:"Deletion cancelled"}[v.action],now)]);
    if(!result.meta.changes)throw new ApiError(409,"Request status changed. Refresh your account.");
    return GET();
  }catch(e){return failure(e);}
}
