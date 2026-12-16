import {db,ApiError} from "@/lib/database";
import {processDocument} from "./services";
import {stage,cleanup,type Location} from "./storage";
import type {Source} from "./model";

type Job=Location&Source&{attempts:number;lease:string|null};
export type Keys=readonly [string,string];

function event(workspace:string,id:string,actor:string,action:string,detail:string){
  return db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
    SELECT ?,?,?,?,?,?,? WHERE changes()=1`)
    .bind(crypto.randomUUID(),workspace,id,action,actor,detail,new Date().toISOString());
}

export async function processSource(keys:Keys,id:string,actor:string,manual=false){
  const now=Date.now(),lease=crypto.randomUUID();
  const [claim]=await db().batch([db().prepare(`UPDATE contract_sources SET lease=?,available_at=?,attempts=attempts+1
    WHERE workspace_id=? AND project_id=? AND id=? AND status='uploaded'
    AND (available_at<=? OR (? AND lease IS NULL))
    AND (? OR attempts<5) AND EXISTS(SELECT 1 FROM workspaces WHERE id=? AND archived_at IS NULL)`)
    .bind(lease,now+180000,...keys,id,now,Number(manual),Number(manual),keys[0])]);
  const row=await db().prepare("SELECT * FROM contract_sources WHERE workspace_id=? AND project_id=? AND id=?")
    .bind(...keys,id).first<Job>();
  if(!row)throw new ApiError(404,"Document unavailable.");
  if(!claim.meta.changes||row.lease!==lease)return {id,status:row.status,issue:row.issue};
  try{
    const result=await processDocument({...row,original:await stage(row)});
    const status=result.clauses?"ready":"quarantined";
    const [saved]=await db().batch([
      db().prepare(`UPDATE contract_sources SET clauses=?,issue=?,status=?,lease=NULL,available_at=0,
        original=CASE WHEN object_key IS NULL THEN original ELSE zeroblob(0) END
        WHERE workspace_id=? AND project_id=? AND id=? AND lease=?`)
        .bind(result.clauses?JSON.stringify(result.clauses):null,result.issue,status,...keys,id,lease),
      event(keys[0],id,actor,"Document "+status,row.filename+" · "+(result.issue??"Review required")),
    ]);
    if(!saved.meta.changes)throw new ApiError(409,"Processing changed. Refresh the vault.");
    return {id,status,issue:result.issue};
  }catch(error){
    const issue=row.attempts>=5?"Automatic retries exhausted. Retry manually.":"Processing interrupted. Retry from the vault.";
    await db().batch([
      db().prepare(`UPDATE contract_sources SET lease=NULL,issue=?,available_at=?
        WHERE workspace_id=? AND project_id=? AND id=? AND lease=?`)
        .bind(issue,Date.now()+60000*2**Math.min(row.attempts-1,5),...keys,id,lease),
      event(keys[0],id,actor,"Document processing failed","Attempt "+row.attempts),
    ]);
    throw error;
  }
}

export async function drain(){
  const now=Date.now();
  const queue=await db().prepare(`SELECT s.workspace_id,s.project_id,s.id FROM contract_sources s
    JOIN workspaces w ON w.id=s.workspace_id WHERE s.status='uploaded' AND s.available_at<=?
    AND s.attempts<5 AND w.archived_at IS NULL ORDER BY s.available_at,s.created_at LIMIT 5`)
    .bind(now).all<Location>();
  let failed=0;
  for(const job of queue.results){
    try{await processSource([job.workspace_id,job.project_id],job.id,"Document worker");}
    catch{failed++;}
  }
  const pending=await db().prepare("SELECT object_key FROM object_cleanup ORDER BY created_at LIMIT 10").all<{object_key:string}>();
  for(const row of pending.results){
    try{await cleanup(row.object_key);}catch{failed++;}
  }
  return {selected:queue.results.length,cleanup:pending.results.length,failed};
}
