import {z} from "zod";
import {ApiError,body,db,failure,json,requireRole} from "@/lib/server";
import {calendarDay} from "@/lib/calendar";
import {context,record} from "@/features/contracts/access";
import {movement,reconcile,type Posting} from "@/features/commercial/ledger";

async function load(request:Request){
  const {w,u,keys,params}=await context(request);
  requireRole(w.role,["owner"]);
  const change=params.get("change")??"";
  const filter=[...keys,change] as const;
  const row=await db().prepare(`SELECT amount,status,version FROM changes WHERE workspace_id=? AND project_id=? AND id=?`)
    .bind(...filter).first<{amount:number;status:string;version:number}>();
  if(!row)throw new ApiError(404,"Request unavailable.");
  if(!["approved","delivered"].includes(row.status))throw new ApiError(409,"Approval required.");
  const result=await db().prepare(`SELECT currency,sequence,entry,actor,created_at FROM ledger
    WHERE workspace_id=? AND project_id=? AND change_id=? ORDER BY sequence`).bind(...filter)
    .all<Omit<Posting,"entry"|"approved">&{entry:string}>();
  const rows=result.results.map(r=>({...r,...z.object({approved:z.number(),entry:movement}).parse(JSON.parse(r.entry))}));
  return {w,u,filter,change,row,rows,today:calendarDay(w.timezone)};
}

export async function GET(request:Request){
  try{
    const {w,row,rows,today}=await load(request);
    return json({rows,summary:reconcile(rows,row.amount,w.currency,today)});
  }catch(error){return failure(error);}
}

const input=z.object({sequence:z.number().int().nonnegative(),entry:movement}).strict();
export async function POST(request:Request){
  try{
    const {w,u,row,filter,change,rows,today}=await load(request);
    const {sequence,entry}=input.parse(await body(request));
    if(sequence!==rows.length)throw new ApiError(409,"Refresh the ledger first.");
    const next={approved:row.amount,sequence:sequence+1,currency:w.currency,actor:u.email,created_at:new Date().toISOString(),entry};
    let summary;
    try{summary=reconcile([...rows,next],row.amount,w.currency,today);}
    catch{throw new ApiError(409,"Entry conflicts with invoice or payment history.");}
    const [saved]=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO ledger(id,workspace_id,project_id,change_id,sequence,currency,entry,actor,created_at)
        SELECT ?,workspace_id,project_id,id,?,?,?,?,? FROM changes
        WHERE workspace_id=? AND project_id=? AND id=? AND version=? AND status IN ('approved','delivered')`)
        .bind(crypto.randomUUID(),next.sequence,next.currency,JSON.stringify({approved:row.amount,entry}),next.actor,next.created_at,...filter,row.version),
      record(w.id,change,"Ledger entry",u.email,"Entry "+next.sequence+" · "+entry.kind),
    ]);
    if(saved.meta.changes!==1)throw new ApiError(409,"Refresh the ledger first.");
    return json({summary},201);
  }catch(error){return failure(error);}
}
