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
    const [projects,changes,ledger]=await db().batch<ProjectRow|RequestRow|LedgerRow>([
      db().prepare("SELECT id,name,budget,due_date FROM projects WHERE workspace_id=? ORDER BY name,id").bind(w.id),
      db().prepare("SELECT id,project_id,title,status,amount,delay_days FROM changes WHERE workspace_id=? ORDER BY delay_days DESC,id").bind(w.id),
      db().prepare("SELECT project_id,change_id,sequence,currency,entry,created_at FROM ledger WHERE workspace_id=? ORDER BY change_id,sequence").bind(w.id),
    ]);
    return json(portfolio(projects.results as ProjectRow[],changes.results as RequestRow[],ledger.results as LedgerRow[],w.currency,w.timezone,date,today));
  }catch(error){return failure(error);}
}
