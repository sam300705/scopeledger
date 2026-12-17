import {z} from "zod";
import {ApiError,authorize,body,db,failure,json,requireRole} from "@/lib/server";
import {template} from "@/features/notifications/templates";
import {record} from "@/features/contracts/access";

async function scope(request:Request){
  const params=new URL(request.url).searchParams;
  const ctx=await authorize(params.get("workspace")??"");
  requireRole(ctx.w.role,["owner"]);
  return {...ctx,params};
}

export async function GET(request:Request){
  try{
    const {w,u,params}=await scope(request);
    const offset=z.coerce.number().int().nonnegative().max(1000000).parse(params.get("offset")??0);
    const [entries,counts,pref]=await db().batch([
      db().prepare(`SELECT n.id,n.topic,n.entity_id,n.created_at,n.state,n.attempts,n.failures,r.reader IS NULL unread
        FROM notifications n LEFT JOIN notification_reads r ON r.notice_id=n.id AND r.reader=?
        WHERE n.workspace_id=? ORDER BY n.created_at DESC,n.id DESC LIMIT 21 OFFSET ?`).bind(u.userId,w.id,offset),
      db().prepare(`SELECT count(*) total,count(*)-count(r.reader) unread,
        count(CASE WHEN n.state IN ('queued','running','retry') THEN 1 END) pending,
        count(CASE WHEN n.state='failed' THEN 1 END) failed
        FROM notifications n LEFT JOIN notification_reads r ON r.notice_id=n.id AND r.reader=? WHERE n.workspace_id=?`).bind(u.userId,w.id),
      db().prepare("SELECT reminders,email FROM notification_preferences WHERE workspace_id=?").bind(w.id)
    ]);
    const rows=entries.results as {id:string;topic:string;entity_id:string;failures:string}[];
    return json({entries:rows.slice(0,20).map(r=>({...r,failures:JSON.parse(r.failures),preview:template(r.topic,r.entity_id)})),
      more:rows.length>20,counts:counts.results[0],preferences:pref.results[0]??{reminders:1,email:0},emailAvailable:u.provider==="oidc"&&!w.demo});
  }catch(error){return failure(error);}
}

const input=z.discriminatedUnion("action",[
  z.object({action:z.literal("read"),id:z.string().max(200),read:z.boolean()}).strict(),
  z.object({action:z.literal("preferences"),email:z.boolean(),reminders:z.boolean()}).strict()
]);

export async function PATCH(request:Request){
  try{
    const {w,u}=await scope(request);
    const v=input.parse(await body(request));
    if(v.action==="read"){
      await db().batch([v.read?db().prepare(`INSERT OR IGNORE INTO notification_reads(notice_id,reader)
        SELECT id,? FROM notifications WHERE workspace_id=? AND id=?`).bind(u.userId,w.id,v.id):
        db().prepare(`DELETE FROM notification_reads WHERE reader=? AND notice_id IN
          (SELECT id FROM notifications WHERE workspace_id=? AND id=?)`).bind(u.userId,w.id,v.id)]);
    }else{
      if(v.email&&(w.demo||u.provider!=="oidc"))throw new ApiError(403,"Email requires an independent workspace.");
      const email=Number(v.email);
      await db().batch([
        db().prepare(`UPDATE notifications SET state='disabled' WHERE workspace_id=? AND state IN ('queued','retry')
          AND (?=0 OR NOT EXISTS(SELECT 1 FROM notification_preferences WHERE workspace_id=? AND email=1))`).bind(w.id,email,w.id),
        db().prepare(`INSERT INTO notification_preferences(workspace_id,email,reminders) VALUES(?,?,?)
          ON CONFLICT(workspace_id) DO UPDATE SET email=excluded.email,reminders=excluded.reminders`)
          .bind(w.id,email,Number(v.reminders)),
        record(w.id,w.id,"Notification preferences updated",u.email,"Email "+(v.email?"enabled":"disabled")+" · Reminders "+(v.reminders?"enabled":"disabled"))
      ]);
    }
    return json({ok:true});
  }catch(error){return failure(error);}
}
