import {settings} from "@/features/auth/session";
import {z} from "zod";
import {body,db,failure,json,requireRole,ApiError} from "@/lib/server";
import {context,record} from "@/features/contracts/access";
import {calendarDay} from "@/lib/calendar";
import {draft,terms,type Source} from "@/features/proposals/domain";

async function scope(request:Request){
  const ctx=await context(request);
  requireRole(ctx.w.role,["owner","editor"]);
  const change=ctx.params.get("change")??"";
  return {...ctx,change,filter:[...ctx.keys,change] as const};
}

export async function GET(request:Request){
  try{
    const {filter,params,w,u}=await scope(request);
    const id=params.get("id");
    const [history,selected,issues,feedback]=await db().batch<{id:string;sequence:number;snapshot:string}>([
      db().prepare(`SELECT id,sequence FROM proposals WHERE workspace_id=? AND project_id=? AND change_id=?
        ORDER BY sequence DESC`).bind(...filter),
      db().prepare(`SELECT snapshot FROM proposals WHERE workspace_id=? AND project_id=? AND change_id=?
        ${id?"AND id=?":""} ORDER BY sequence DESC LIMIT 1`).bind(...filter,...(id?[id]:[])),
      db().prepare(`SELECT i.proposal_id,i.issued_at,i.expires,i.zone,i.email,i.revoked_at,
        (SELECT action FROM proposal_responses WHERE proposal_id=i.proposal_id AND action IN ('approved','rejected')) decision FROM proposal_issues i
        JOIN proposals d ON d.id=i.proposal_id WHERE d.workspace_id=? AND d.project_id=? AND d.change_id=?
        ORDER BY i.sequence DESC`).bind(...filter),
      db().prepare(`SELECT r.sequence,r.action,r.message,r.created_at FROM proposal_responses r WHERE proposal_id=(
        SELECT id FROM proposals WHERE workspace_id=? AND project_id=? AND change_id=? ${id?"AND id=?":""}
        ORDER BY sequence DESC LIMIT 1) ORDER BY r.sequence`).bind(...filter,...(id?[id]:[]))
    ]);
    if(id&&!selected.results.length)throw new ApiError(404,"Draft unavailable.");
    const records=issues.results as unknown as {proposal_id:string;decision:string|null;expires:string;zone:string;revoked_at:string|null}[];
    return json({responses:feedback.results,canIssue:w.role==="owner"&&u.provider==="oidc",
      issues:records.map((r,index)=>({...r,status:r.decision?r.decision:r.revoked_at?"revoked":index?"superseded":calendarDay(r.zone)>r.expires?"expired":"issued"})),
      history:history.results,entry:selected.results.length?JSON.parse(selected.results[0].snapshot):null});
  }catch(error){return failure(error);}
}

const input=z.object({sequence:z.number().int().nonnegative(),estimate:z.string().uuid(),details:terms}).strict();
export async function POST(request:Request){
  try{
    const {w,u,filter,change}=await scope(request);
    const {sequence,estimate,details}=input.parse(await body(request));
    if(details.expires<=calendarDay(w.timezone))throw new ApiError(400,"Choose a future expiry date.");
    const source=await db().prepare(`SELECT w.name agency,w.brand,w.monogram,p.name project,p.client,c.description request,
      json_extract(r.decisions,'$.overall') classification,e.snapshot,e.currency,p.revision
      FROM estimates e JOIN workspaces w ON w.id=e.workspace_id AND w.currency=e.currency
      JOIN projects p ON p.id=e.project_id AND p.workspace_id=w.id
      JOIN changes c ON c.id=e.change_id AND c.project_id=p.id AND c.workspace_id=w.id
      JOIN analysis_reviews r ON r.id=e.review_id
      WHERE e.workspace_id=? AND e.project_id=? AND e.change_id=? AND e.id=?`)
      .bind(...filter,estimate).first<Source&{snapshot:string;revision:number}>();
    if(!source)throw new ApiError(409,"Save an estimate linked to a human review first.");
    const id=crypto.randomUUID(),now=new Date().toISOString();
    const entry=draft(source,details,JSON.parse(source.snapshot),sequence+1,id,now);
    const [saved]=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO proposals(id,workspace_id,project_id,change_id,estimate_id,sequence,snapshot,actor,created_at)
        SELECT ?,e.workspace_id,e.project_id,e.change_id,e.id,?,?,?,? FROM estimates e
        JOIN changes c ON c.id=e.change_id JOIN projects p ON p.id=e.project_id
        JOIN analysis_reviews r ON r.id=e.review_id
        WHERE e.workspace_id=? AND e.project_id=? AND e.change_id=? AND e.id=?
        AND c.status='pending' AND p.archived_at IS NULL AND p.revision=?
        AND r.analysis_id=(SELECT id FROM analysis_runs WHERE change_id=c.id ORDER BY sequence DESC LIMIT 1)
        AND coalesce((SELECT max(sequence) FROM proposals WHERE change_id=c.id),0)=?`)
        .bind(id,entry.version,JSON.stringify(entry),u.email,now,...filter,estimate,source.revision,sequence),
      record(w.id,change,"Proposal draft saved",u.email,"Version "+entry.version)
    ]);
    if(!saved.meta.changes)throw new ApiError(409,"Check the latest review, project and draft version.");
    return json(entry,201);
  }catch(error){return failure(error);}
}

const lifecycle=z.discriminatedUnion("action",[
  z.object({action:z.literal("issue"),id:z.string().uuid(),email:z.string().email().toLowerCase(),
    account:z.string().uuid(),confirmed:z.literal(true)}).strict(),
  z.object({action:z.literal("revoke"),id:z.string().uuid()}).strict()
]);

export async function PATCH(request:Request){
  try{
    const {w,u,filter,change}=await scope(request);
    requireRole(w.role,["owner"]);
    const config=settings();
    if(config.mode!=="oidc"||u.provider!=="oidc")throw new ApiError(403,"Independent accounts required.");
    const v=lifecycle.parse(await body(request));
    const now=new Date().toISOString();
    const statement=v.action==="revoke"?
      db().prepare(`UPDATE proposal_issues SET revoked_at=?,revoked_by=?
        WHERE proposal_id=? AND revoked_at IS NULL AND change_id IN
          (SELECT id FROM changes WHERE workspace_id=? AND project_id=? AND id=? AND status='pending')
        AND sequence=(SELECT max(sequence) FROM proposal_issues WHERE change_id=?)`)
        .bind(now,u.userId,v.id,...filter,change):
      db().prepare(`INSERT OR IGNORE INTO proposal_issues
        (proposal_id,change_id,sequence,contact_id,recipient,email,issuer,issued_at,expires,zone)
        SELECT d.id,c.id,d.sequence,t.id,a.id,t.email,w.owner_id,?,json_extract(d.snapshot,'$.details.expires'),w.timezone
        FROM proposals d JOIN changes c ON c.id=d.change_id AND c.workspace_id=d.workspace_id AND c.project_id=d.project_id
        JOIN workspaces w ON w.id=c.workspace_id JOIN projects p ON p.id=c.project_id AND p.workspace_id=w.id
        JOIN client_projects cp ON cp.project_id=p.id JOIN clients cl ON cl.id=cp.client_id AND cl.workspace_id=w.id
        JOIN client_contacts t ON t.client_id=cl.id AND t.active=1 AND t.can_approve=1
        JOIN users a ON a.email=t.email AND (t.principal IS NULL OR t.principal=a.id)
        JOIN estimates e ON e.id=d.estimate_id AND e.change_id=c.id AND e.currency=w.currency
        JOIN analysis_reviews r ON r.id=e.review_id
        WHERE d.workspace_id=? AND d.project_id=? AND d.change_id=? AND d.id=?
        AND w.owner_id=? AND w.archived_at IS NULL AND w.timezone=?
        AND a.id=? AND a.issuer=? AND a.id<>w.owner_id AND t.email=?
        AND c.status='pending' AND p.archived_at IS NULL
        AND d.sequence=(SELECT max(sequence) FROM proposals WHERE change_id=c.id)
        AND e.sequence=(SELECT max(sequence) FROM estimates WHERE change_id=c.id)
        AND r.analysis_id=(SELECT id FROM analysis_runs WHERE change_id=c.id ORDER BY sequence DESC LIMIT 1)
        AND NOT EXISTS(SELECT 1 FROM json_each(r.decisions,'$.labels') WHERE value NOT IN ('in_scope','out_of_scope','partially_in_scope'))
        AND json_extract(d.snapshot,'$.details.expires')>=?
        AND json_extract(d.snapshot,'$.client')=p.client AND json_extract(d.snapshot,'$.project')=p.name`)
        .bind(now,...filter,v.id,u.userId,w.timezone,v.account,config.issuer,v.email,calendarDay(w.timezone));
    const [saved]=await db().batch([statement,
      record(w.id,change,v.action==="issue"?"Proposal issued":"Proposal revoked",u.email,v.id),
      ...(v.action==="issue"?[db().prepare(`UPDATE client_contacts SET principal=?
        WHERE changes()=1 AND id=(SELECT contact_id FROM proposal_issues WHERE proposal_id=?) AND principal IS NULL`)
        .bind(v.account,v.id)]:[])
    ]);
    if(!saved.meta.changes)throw new ApiError(409,"Check the current version, resolved review, expiry and authorized recipient.");
    return json({id:v.id,action:v.action});
  }catch(error){return failure(error);}
}
