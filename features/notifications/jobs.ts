import {reminders} from "./reminders";
import {env} from "cloudflare:workers";
import {db} from "../../lib/database";
import {calendarDay} from "../../lib/calendar";
import {template} from "./templates";

type Job={id:string;workspace_id:string;entity_id:string;topic:string;attempts:number};
type Transport={NOTICE_MODE?:string;NOTICE_SERVICE?:{fetch:(req:Request)=>Promise<Response>}};
const config=env as Transport;

async function destination(job:Job,now:number){
  const {workspace_id:w,entity_id:id,topic}=job;
  if(topic==="Invitation created"){
    return (await db().prepare("SELECT email FROM organization_invites WHERE workspace_id=? AND id=? AND expires_at>?")
      .bind(w,id,now).first<{email:string}>())?.email;
  }
  if(topic==="Proposal issued"||topic==="Proposal expiring"){
    const issue=await db().prepare(`SELECT i.email,i.expires,i.zone FROM proposal_issues i
      JOIN changes c ON c.id=i.change_id JOIN projects p ON p.id=c.project_id
      JOIN client_projects cp ON cp.project_id=p.id JOIN client_contacts t ON t.id=i.contact_id AND t.client_id=cp.client_id
      JOIN users u ON u.id=i.recipient AND u.email=i.email
      WHERE c.workspace_id=? AND i.proposal_id=? AND i.revoked_at IS NULL AND c.status='pending'
      AND p.archived_at IS NULL AND t.principal=u.id AND t.email=u.email AND t.active=1 AND t.can_approve=1
      AND i.sequence=(SELECT max(sequence) FROM proposal_issues WHERE change_id=c.id)`)
      .bind(w,id).first<{email:string;expires:string;zone:string}>();
    return issue&&issue.expires>=calendarDay(issue.zone,new Date(now))?issue.email:undefined;
  }
  return (await db().prepare("SELECT u.email FROM workspaces w JOIN users u ON u.id=w.owner_id WHERE w.id=? AND w.auth_mode='oidc'")
    .bind(w).first<{email:string}>())?.email;
}

async function deliver(job:Job,now:number){
  const pref=await db().prepare(`SELECT n.email,n.reminders,w.demo,w.id,w.currency,w.timezone FROM workspaces w
    LEFT JOIN notification_preferences n ON n.workspace_id=w.id WHERE w.id=? AND w.archived_at IS NULL`)
    .bind(job.workspace_id).first<{email:number;reminders:number;demo:number;id:string;currency:string;timezone:string}>();
  if(!pref)return "cancelled";
  const mode=config.NOTICE_MODE;
  if(mode!=="preview"&&mode!=="live")return "disabled";
  if(mode==="live"&&(!pref.email||pref.demo))return "disabled";
  if(!job.id.startsWith("event:")&&!job.id.startsWith("issue:")&&
    (pref.reminders===0||!(await reminders(pref,now)).some(r=>r.id===job.id)))return "cancelled";
  const to=await destination(job,now);
  if(!to)return "cancelled";
  if(mode==="preview")return "preview";
  if(!config.NOTICE_SERVICE)throw Error("Missing mail service");
  const response=await config.NOTICE_SERVICE.fetch(new Request("https://notifications.internal/send",{
    method:"POST",signal:AbortSignal.timeout(5000),headers:{"Content-Type":"application/json","Idempotency-Key":job.id},
    body:JSON.stringify({to,...template(job.topic,job.entity_id)}),
  }));
  if(!response.ok)throw Error("Delivery failed");
  return "accepted";
}

export async function processQueue(now=Date.now()){
  const jobs=await db().prepare(`SELECT id,workspace_id,entity_id,topic,attempts FROM notifications
    WHERE state IN ('queued','retry','running') AND available_at<=? ORDER BY available_at,created_at,id LIMIT 10`)
    .bind(now).all<Job>();
  let failed=0,processed=0;
  for(const job of jobs.results){
    const token=crypto.randomUUID();
    const [claim]=await db().batch([db().prepare(`UPDATE notifications SET state='running',lease=?,available_at=?,attempts=attempts+1
      WHERE id=? AND state IN ('queued','retry','running') AND available_at<=? AND attempts=?`)
      .bind(token,now+120000,job.id,now,job.attempts)]);
    if(!claim.meta.changes)continue;
    processed++;
    let state:string;
    try{state=await deliver(job,now);}
    catch{state=job.attempts>=4?"failed":"retry";failed++;}
    await db().batch([db().prepare(`UPDATE notifications SET state=?,lease=NULL,available_at=?,
      failures=CASE WHEN ? IN ('failed','retry') THEN json_insert(failures,'$[#]',?) ELSE failures END
      WHERE id=? AND lease=?`).bind(state,now+120000*2**Math.min(job.attempts,5),state,now,job.id,token)]);
  }
  return {processed,failed};
}
