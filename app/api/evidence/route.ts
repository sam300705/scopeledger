import {z} from "zod";
import {ApiError,audit,authorize,db,failure,requireRole} from "@/lib/server";
import {csvCell,type AuditEvent} from "@/lib/domain";
import {eventFilters} from "@/features/activity/query";

function headers(name:string,type="application/json"){
  return {"Content-Type":type+"; charset=utf-8","Content-Disposition":'attachment; filename="scopeledger-'+name+'"',
    "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
}

export async function GET(request:Request){
  try{
    const params=new URL(request.url).searchParams;
    const {w,u}=await authorize(params.get("workspace")??"");
    const format=z.enum(["csv","json","summary","bundle"]).parse(params.get("format"));
    const {filters,values}=eventFilters(params,w.id);
    const where=filters.join(" AND ");
    const now=new Date().toISOString();
    if(format==="bundle"){
      requireRole(w.role,["owner"]);
      const project=params.get("project");
      if(!project||[...params.keys()].some(k=>!["workspace","project","format"].includes(k)))
        throw new ApiError(400,"Select a project without other filters.");
      const keys=[w.id,project] as const;
      const select=(sql:string)=>db().prepare(sql).bind(...keys);
      const sections={
        project:select("SELECT id,name,client,budget,rate,due_date,revision,lifecycle FROM projects WHERE workspace_id=? AND id=?"),
        sources:select("SELECT id,filename,kind,sha256,predecessor,revision,status,created_at FROM contract_sources WHERE workspace_id=? AND project_id=?"),
        removed:select("SELECT id,sha256,removed_at FROM retired_sources WHERE workspace_id=? AND project_id=?"),
        baselines:select("SELECT id,source_id,parent_id,version,effective_date,reviewer,published_by,published_at,decisions FROM baseline_versions WHERE workspace_id=? AND project_id=? AND published_at IS NOT NULL ORDER BY version"),
        requests:select("SELECT id,title,description,source,amount,status,baseline_id,evidence,approver,created_at,updated_at FROM changes WHERE workspace_id=? AND project_id=?"),
        analyses:select(`SELECT a.id,a.change_id,a.baseline_id,a.sequence,a.result,a.created_at,r.id review_id,r.decisions,r.actor reviewer,r.created_at reviewed_at
          FROM analysis_runs a LEFT JOIN analysis_reviews r ON r.analysis_id=a.id WHERE a.workspace_id=? AND a.project_id=?`),
        estimates:select("SELECT id,change_id,sequence,review_id,currency,snapshot,actor,created_at FROM estimates WHERE workspace_id=? AND project_id=?"),
        proposals:select(`SELECT d.id,d.change_id,d.sequence,d.estimate_id,d.snapshot,d.created_at,i.issued_at,i.revoked_at,i.email,i.zone
          FROM proposals d LEFT JOIN proposal_issues i ON i.proposal_id=d.id WHERE d.workspace_id=? AND d.project_id=?`),
        responses:select(`SELECT r.proposal_id,r.sequence,r.action,r.message,r.created_at FROM proposal_responses r
          JOIN proposals d ON d.id=r.proposal_id WHERE d.workspace_id=? AND d.project_id=?`),
        ledger:select("SELECT id,change_id,sequence,currency,entry,actor,created_at FROM ledger WHERE workspace_id=? AND project_id=? ORDER BY change_id,sequence"),
        events:db().prepare("SELECT id,entity_id,actor,action,detail,created_at FROM events WHERE "+where+" ORDER BY created_at,id").bind(...values)
      };
      const results=await db().batch(Object.values(sections));
      if(!results[0].results.length)throw new ApiError(404,"Project unavailable.");
      const content=Object.fromEntries(Object.keys(sections).map((key,i)=>[key,results[i].results]));
      await db().batch([audit(w.id,project,"Evidence export",u.email,"Internal project bundle")]);
      return Response.json({schema:1,created:now,currency:w.currency,...content},{headers:headers("project.json")});
    }
    const [snapshot]=await db().batch<{last:number}>([
      db().prepare("SELECT coalesce(max(rowid),0) last FROM events WHERE workspace_id=?").bind(w.id),
      audit(w.id,w.id,"Evidence export",u.email,format)
    ]);
    const through=snapshot.results[0].last;
    if(format==="summary"){
      const summary=await db().prepare(`SELECT action,count(*) total,min(created_at) earliest,max(created_at) latest
        FROM events WHERE ${where} AND rowid<=? GROUP BY action ORDER BY action`).bind(...values,through).all();
      return Response.json({created:now,actions:summary.results},{headers:headers("summary.json")});
    }
    const csv=format==="csv";
    const fields=["id","entity_id","action","actor","detail","created_at"] as const;
    const encoder=new TextEncoder();
    let last:AuditEvent|undefined;
    const stream=new ReadableStream<Uint8Array>({
      async pull(controller){
        if(last)await authorize(w.id);
        const {results}=await db().prepare(`SELECT ${fields.join(",")} FROM events WHERE ${where} AND rowid<=?
          ${last?"AND (created_at,id)<(?,?)":""} ORDER BY created_at DESC,id DESC LIMIT 101`)
          .bind(...values,through,...(last?[last.created_at,last.id]:[])).all<AuditEvent>();
        const rows=results.slice(0,100);
        const separator=csv?"\r\n":",";
        const prefix=last?separator:csv?"\uFEFF"+fields.join(",")+separator:"[";
        const text=rows.map(r=>csv?fields.map(k=>csvCell(r[k])).join(","):JSON.stringify(r)).join(separator);
        controller.enqueue(encoder.encode(prefix+text+(!csv&&results.length<=100?"]":"")));
        if(results.length<=100)controller.close();
        else last=rows.at(-1);
      }
    });
    return new Response(stream,{headers:headers("events."+format,csv?"text/csv":"application/json")});
  }catch(error){return failure(error);}
}
