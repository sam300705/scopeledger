import {z} from "zod";
import {ApiError,identity,body,db,failure,json} from "@/lib/server";
import {calendarDay} from "@/lib/calendar";
import {record} from "@/features/contracts/access";
import type {Proposal} from "@/features/proposals/domain";

const access=` FROM proposal_issues i JOIN proposals d ON d.id=i.proposal_id AND d.change_id=i.change_id
  JOIN changes c ON c.id=i.change_id AND c.workspace_id=d.workspace_id AND c.project_id=d.project_id
  JOIN projects p ON p.id=c.project_id AND p.workspace_id=d.workspace_id
  JOIN workspaces w ON w.id=d.workspace_id AND w.auth_mode='oidc'
  JOIN client_projects cp ON cp.project_id=p.id
  JOIN client_contacts t ON t.id=i.contact_id AND t.client_id=cp.client_id AND t.principal=i.recipient
  WHERE i.recipient=? AND i.email=? AND t.email=i.email AND t.active=1 AND t.can_approve=1
  AND i.revoked_at IS NULL AND w.archived_at IS NULL AND p.archived_at IS NULL`;

async function recipient(request:Request){
  const u=await identity();
  if(u.provider!=="oidc")throw new ApiError(403,"Sign in with your independent account.");
  const id=new URL(request.url).searchParams.get("id");
  if(request.method!=="GET"||id!==null)z.string().uuid().parse(id);
  return {id,u,args:[u.userId,u.email] as const};
}

type Row={proposal_id:string;issued_at:string;expires:string;zone:string;email:string;snapshot:string;
  sequence:number;latest:number;status:string};

function issueStatus(row:Pick<Row,"sequence"|"latest"|"zone"|"expires"|"status">,decision?:string){
  return decision??(row.sequence!==row.latest?"superseded":
    calendarDay(row.zone)>row.expires?"expired":row.status==="pending"?"issued":"closed");
}

export async function GET(request:Request){
  try{
    const {id,args}=await recipient(request);
    if(id===null){
      const {results}=await db().prepare(`SELECT i.proposal_id,i.sequence,i.zone,i.expires,c.status,
        json_extract(d.snapshot,'$.agency') agency,json_extract(d.snapshot,'$.project') project,
        json_extract(d.snapshot,'$.request') request,json_extract(d.snapshot,'$.version') version,
        (SELECT max(sequence) FROM proposal_issues WHERE change_id=c.id) latest,
        (SELECT action FROM proposal_responses WHERE proposal_id=i.proposal_id AND recipient=i.recipient
          AND action IN ('approved','rejected') LIMIT 1) decision
        ${access} ORDER BY i.issued_at DESC,i.sequence DESC,i.proposal_id`).bind(...args)
        .all<Row & {agency:string;project:string;request:string;version:number;decision?:string}>();
      return json({issues:results.map(r=>({id:r.proposal_id,agency:r.agency,project:r.project,
        request:r.request,version:r.version,expires:r.expires,zone:r.zone,status:issueStatus(r,r.decision)}))});
    }
    const [versions,feedback]=await db().batch<{action?:string}>([
      db().prepare(`SELECT i.proposal_id,i.issued_at,i.expires,i.zone,i.email,d.snapshot,i.sequence,c.status,
        (SELECT max(sequence) FROM proposal_issues WHERE change_id=c.id) latest ${access}
        AND i.change_id=(SELECT change_id FROM proposal_issues WHERE proposal_id=?) ORDER BY i.sequence DESC`).bind(...args,id),
      db().prepare(`SELECT sequence,action,message,created_at FROM proposal_responses WHERE proposal_id=? AND recipient=? ORDER BY sequence`).bind(id,args[0]),
      db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
        SELECT ?,d.workspace_id,i.change_id,'Client viewed proposal',i.email,i.proposal_id,?
        ${access} AND i.proposal_id=?`).bind(crypto.randomUUID(),new Date().toISOString(),...args,id)
    ]);
    const rows=versions.results as unknown as Row[];
    const row=rows.find(r=>r.proposal_id===id);
    if(!row)throw new ApiError(404,"Proposal unavailable.");
    const decision=feedback.results.find(r=>["approved","rejected"].includes(String(r.action)));
    const status=issueStatus(row,decision?.action);
    return json({issue:{proposal_id:id,status,issued_at:row.issued_at,zone:row.zone,email:row.email},
      versions:rows.map(r=>JSON.parse(r.snapshot)),responses:feedback.results});
  }catch(error){return failure(error);}
}

const input=z.object({
  sequence:z.number().int().nonnegative(),action:z.enum(["approved","rejected","revision","clarification","comment"]),
  message:z.string().trim().max(1500),confirmed:z.boolean(),
}).strict();

export async function POST(request:Request){
  try{
    const {id,u,args}=await recipient(request);
    const v=input.parse(await body(request));
    const final=v.action==="approved"||v.action==="rejected";
    if(final?!v.confirmed:!v.message)throw new ApiError(400,"Confirm decisions and include a message for feedback.");
    const row=await db().prepare(`SELECT d.workspace_id,i.change_id,i.zone,d.snapshot ${access} AND i.proposal_id=?`)
      .bind(...args,id).first<{workspace_id:string;change_id:string;zone:string;snapshot:string}>();
    if(!row)throw new ApiError(404,"Proposal unavailable.");
    const proposal=JSON.parse(row.snapshot) as Proposal;
    const now=new Date().toISOString(),response=crypto.randomUUID();
    const statements=[db().prepare(`INSERT OR IGNORE INTO proposal_responses(id,proposal_id,sequence,recipient,action,message,created_at)
      SELECT ?,i.proposal_id,?,i.recipient,?,?,? ${access}
      AND i.proposal_id=? AND c.status='pending' AND i.expires>=?
      AND i.sequence=(SELECT max(sequence) FROM proposal_issues WHERE change_id=c.id)
      AND coalesce((SELECT max(sequence) FROM proposal_responses WHERE proposal_id=i.proposal_id),0)=?`)
      .bind(response,v.sequence+1,v.action,v.message,now,...args,id,calendarDay(row.zone),v.sequence)];
    if(final){
      const approved=Number(v.action==="approved");
      statements.push(db().prepare(`UPDATE changes SET status=?,approver=?,evidence=?,updated_at=?,version=version+1,
        amount=CASE WHEN ? THEN ? ELSE amount END, minutes=CASE WHEN ? THEN ? ELSE minutes END,
        delay_days=CASE WHEN ? THEN ? ELSE delay_days END WHERE id=? AND changes()=1`)
        .bind(v.action,approved?u.email:"","Client "+v.action+" proposal "+id+" on "+now,now,
          approved,proposal.total,approved,proposal.minutes,approved,proposal.delay,row.change_id));
    }
    statements.push(record(row.workspace_id,row.change_id,"Client "+v.action,u.email,"Proposal "+id+" · Response "+response));
    const [saved]=await db().batch(statements);
    if(!saved.meta.changes)throw new ApiError(409,"This proposal has changed or closed. Refresh before responding.");
    return json({id:response},201);
  }catch(error){return failure(error);}
}
