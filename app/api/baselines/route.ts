import {uploadLimit} from "@/features/contracts/services";
import {z} from "zod";
import {ApiError,body,db,failure,json,requireRole} from "@/lib/server";
import {context,record} from "@/features/contracts/access";
import {review,reviewInput} from "@/features/contracts/review";
import type {Snapshot,Version} from "@/features/contracts/model";

type Stored = Version & {decisions:string};

export async function GET(request:Request) {
  try {
    const {params,keys}=await context(request);
    const id=params.get("id");
    if(id!==null&&params.get("context")==="1"){
      const row=await db().prepare(`SELECT b.version,b.effective_date,b.reason,b.decisions,s.filename,s.revision,
        (SELECT count(*) FROM baseline_versions v WHERE v.workspace_id=b.workspace_id AND v.project_id=b.project_id
          AND v.published_at IS NOT NULL AND v.version>b.version) later
        FROM baseline_versions b JOIN contract_sources s ON s.id=b.source_id AND s.workspace_id=b.workspace_id
          AND s.project_id=b.project_id AND s.status='ready'
        WHERE b.workspace_id=? AND b.project_id=? AND b.id=? AND b.published_at IS NOT NULL`)
        .bind(...keys,id).first<Pick<Stored,"decisions"|"version"|"effective_date"|"reason"|"revision"> & {filename:string;later:number}>();
      if(!row)throw new ApiError(404,"Published baseline unavailable.");
      const {decisions,...metadata}=row;
      return json({...metadata,terms:(JSON.parse(decisions) as Snapshot).terms});
    }
    if(id!==null) {
      const row=await db().prepare("SELECT decisions FROM baseline_versions WHERE workspace_id=? AND project_id=? AND id=?")
        .bind(...keys,id).first<Stored>();
      if(!row) throw new ApiError(404,"Baseline unavailable.");
      return json(JSON.parse(row.decisions));
    }
    const result=await db().batch([
      db().prepare(`SELECT id,filename,kind,revision,predecessor,sha256,status,issue,uploaded_by,created_at
        FROM contract_sources WHERE workspace_id=? AND project_id=? ORDER BY created_at DESC,id DESC LIMIT 50`).bind(...keys),
      db().prepare(`SELECT id,source_id,parent_id,version,revision,effective_date,reason,reviewer,reviewed_at,published_by,published_at
        FROM baseline_versions WHERE workspace_id=? AND project_id=? ORDER BY version DESC LIMIT 50`).bind(...keys),
    ]);
    const versions=result[1].results as Version[];
    const today=new Date().toISOString().slice(0,10);
    const effective=versions.find(v=>v.published_at && String(v.effective_date)<=today)?.id??null;
    return json({uploadLimit:uploadLimit(),sources:result[0].results,versions,effective});
  } catch(error) {return failure(error);}
}

export async function POST(request:Request) {
  try {
    const {w,u,keys}=await context(request);
    requireRole(w.role,["owner","reviewer"]);
    const input=reviewInput.parse(await body(request));
    const previous=await db().prepare(`SELECT * FROM baseline_versions WHERE workspace_id=? AND project_id=?
      AND published_at IS NOT NULL ORDER BY version DESC LIMIT 1`).bind(...keys).first<Stored>();
    if((previous?.id??null)!==input.parent || (previous?.version??0)+1!==input.version)
      throw new ApiError(409,"The baseline changed. Refresh before reviewing.");
    if(previous && input.effective<previous.effective_date) throw new ApiError(400,"Choose a date on or after the previous version.");
    const source=await db().prepare(`SELECT clauses FROM contract_sources WHERE workspace_id=? AND project_id=?
      AND id=? AND status='ready'`).bind(...keys,input.source).first<{clauses:string}>();
    if(!source) throw new ApiError(404,"Reviewed source unavailable.");
    const prior:Snapshot=previous?JSON.parse(previous.decisions):{terms:[],ignored:[],retired:[]};
    const snapshot=review(input,JSON.parse(source.clauses),prior.terms);
    const now=new Date().toISOString();
    const id=crypto.randomUUID();
    const values=[JSON.stringify(snapshot),input.effective,input.reason,u.email,now];
    const save=input.revision===0 ?
      db().prepare(`INSERT OR IGNORE INTO baseline_versions
        (id,workspace_id,project_id,source_id,parent_id,version,revision,decisions,effective_date,reason,reviewer,reviewed_at)
        VALUES(?,?,?,?,?,?,1,?,?,?,?,?)`).bind(id,...keys,input.source,input.parent,input.version,...values) :
      db().prepare(`UPDATE baseline_versions SET decisions=?,effective_date=?,reason=?,reviewer=?,reviewed_at=?,revision=revision+1
        WHERE workspace_id=? AND project_id=? AND source_id=? AND version=? AND id=? AND revision=? AND published_at IS NULL`)
        .bind(...values,...keys,input.source,input.version,input.draft??null,input.revision);
    const result=await db().batch([save,record(w.id,input.source,"Baseline reviewed",u.email,
      `v${input.version} · revision ${input.revision+1} · ${input.reason}`)]);
    if(!result[0].meta.changes) throw new ApiError(409,"Check for a legal hold, a newer draft or a document already in use. Refresh the vault.");
    return json({id:input.draft??id,version:input.version,revision:input.revision+1});
  } catch(error) {return failure(error);}
}

export async function PATCH(request:Request) {
  try {
    const {w,u,keys}=await context(request);
    requireRole(w.role,["owner","reviewer"]);
    const input=z.object({id:z.string().uuid(),revision:z.number().int().positive(),
      action:z.enum(["publish","discard"]),confirmed:z.literal(true)}).strict().parse(await body(request));
    const publish=input.action==="publish";
    const where="WHERE workspace_id=? AND project_id=? AND id=? AND revision=? AND published_at IS NULL";
    const update=publish ?
      db().prepare("UPDATE baseline_versions SET published_by=?,published_at=? "+where)
        .bind(u.email,new Date().toISOString(),...keys,input.id,input.revision) :
      db().prepare("DELETE FROM baseline_versions "+where).bind(...keys,input.id,input.revision);
    const result=await db().batch([update,record(w.id,input.id,publish?"Baseline published":"Draft discarded",u.email,
      "Baseline "+input.id+" · reviewed revision "+input.revision)]);
    if(!result[0].meta.changes) throw new ApiError(409,"Check for a newer draft or an active legal hold.");
    return json({id:input.id});
  } catch(error) {return failure(error);}
}
