import {z} from "zod";
import {authorize,db,failure,json,requireRole,ApiError} from "@/lib/server";
import {calendarDay} from "@/lib/calendar";
import {portfolio,type ProjectRow,type RequestRow,type LedgerRow} from "@/features/commercial/portfolio";

export async function GET(request:Request){
  try{
    const params=new URL(request.url).searchParams;
    const {w}=await authorize(params.get("workspace")??"");
    requireRole(w.role,["owner"]);
    const today=calendarDay(w.timezone);
    const date=z.string().date().parse(params.get("through")??today);
    if(date>today)throw new ApiError(400,"Choose today or an earlier ledger date.");
    const [projects,changes,ledger,reviews]=await db().batch<ProjectRow|RequestRow|LedgerRow>([
      db().prepare(`SELECT p.id,p.name,p.budget,p.due_date,p.archived_at,
        coalesce(t.id,p.id) clientId,coalesce(t.company,p.client) client
        FROM projects p LEFT JOIN client_projects cp ON cp.project_id=p.id
        LEFT JOIN clients t ON t.id=cp.client_id AND t.workspace_id=p.workspace_id
        WHERE p.workspace_id=? ORDER BY p.name,p.id`).bind(w.id),
      db().prepare(`SELECT c.id,c.project_id,c.title,c.status,c.amount,c.delay_days,c.created_at,
        a.id analysis,json_extract(r.decisions,'$.action') decision,
        coalesce(json_extract(r.decisions,'$.overall'),json_extract(a.result,'$.overall_classification')) classification,
        i.issued_at,i.expires,i.zone,i.revoked_at,json_extract(d.snapshot,'$.total') quote,
        json_extract(d.snapshot,'$.currency') quoteCurrency,b.created_at accepted
        FROM changes c
        LEFT JOIN analysis_runs a ON a.id=(SELECT id FROM analysis_runs WHERE change_id=c.id AND workspace_id=c.workspace_id ORDER BY sequence DESC LIMIT 1)
        LEFT JOIN analysis_reviews r ON r.analysis_id=a.id
        LEFT JOIN proposal_issues i ON i.proposal_id=(SELECT proposal_id FROM proposal_issues WHERE change_id=c.id ORDER BY sequence DESC LIMIT 1)
        LEFT JOIN proposals d ON d.id=i.proposal_id AND d.workspace_id=c.workspace_id AND d.change_id=c.id
        LEFT JOIN proposal_responses b ON b.proposal_id=i.proposal_id AND b.action='approved'
        WHERE c.workspace_id=? ORDER BY c.delay_days DESC,c.id`).bind(w.id),
      db().prepare("SELECT project_id,change_id,sequence,currency,entry,created_at FROM ledger WHERE workspace_id=? ORDER BY change_id,sequence").bind(w.id),
      db().prepare(`SELECT a.project_id,r.created_at,json_extract(r.decisions,'$.action') action
        FROM analysis_reviews r JOIN analysis_runs a ON a.id=r.analysis_id WHERE a.workspace_id=?`).bind(w.id),
    ]);
    return json({demo:!!w.demo,...portfolio(projects.results as ProjectRow[],changes.results as RequestRow[],ledger.results as LedgerRow[],w.currency,w.timezone,date,today,reviews.results as unknown as {project_id:string;created_at:string;action:string}[])});
  }catch(error){return failure(error);}
}
