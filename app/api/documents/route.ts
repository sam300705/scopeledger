import {z} from "zod";
import {ApiError, body, checkOrigin, db, failure, json, requireRole} from "@/lib/server";
import {context,record} from "@/features/contracts/access";
import {processSource} from "@/features/contracts/jobs";
import {bindings,destination,original,cleanup,reconcile,type Location} from "@/features/contracts/storage";
import {uploadLimit} from "@/features/contracts/services";
import {kinds,type Source} from "@/features/contracts/model";

type Scope = Awaited<ReturnType<typeof context>>;
type Stored = Source & Location & {original:ArrayBuffer; clauses:string|null};

async function readUpload(request:Request) {
  const reader=request.body?.getReader();
  if(!reader) throw new ApiError(400,"Choose a document.");
  const maxBytes=uploadLimit();
  const data=new Uint8Array(maxBytes);
  let size=0;
  while(true){
    const {value,done}=await reader.read();
    if(done) break;
    if(size+value.length>maxBytes) {
      await reader.cancel();
      throw new ApiError(413,"File exceeds the configured document limit.");
    }
    data.set(value,size);
    size+=value.length;
  }
  if(!size) throw new ApiError(400,"The file is empty.");
  return data.slice(0,size);
}

async function source(scope:Scope,id:string) {
  const row=await db().prepare("SELECT * FROM contract_sources WHERE workspace_id=? AND project_id=? AND id=?")
    .bind(...scope.keys,id).first<Stored>();
  if(!row) throw new ApiError(404,"Document unavailable.");
  return row;
}

async function dispatch(scope:Scope,id:string){
  if(bindings.DOCUMENT_BACKGROUND==="true"){
    const row=await source(scope,id);
    if(row.status==="uploaded"&&bindings.DOCUMENT_QUEUE){
      // D1 is authoritative. A missed wake-up is covered by the scheduled drain.
      try{await bindings.DOCUMENT_QUEUE.send({kind:"drain"});}
      catch{console.warn(JSON.stringify({event:"document_queue_deferred"}));}
    }
    return json({id,status:row.status,issue:row.issue},row.status==="uploaded"?202:200);
  }
  return json(await processSource(scope.keys,id,scope.u.email,true));
}

export async function GET(request:Request) {
  try {
    const scope=await context(request);
    if(scope.params.get("inventory")==="1"){
      requireRole(scope.w.role,["owner"]);
      return json(await reconcile(...scope.keys));
    }
    const row=await source(scope,scope.params.get("id")??"");
    if(row.status!=="ready") throw new ApiError(409,"This file is not available for review.");
    if(scope.params.get("download")==="1") {
      return new Response(new Uint8Array(await original(row)),{headers:{
        "Content-Type":"application/octet-stream","X-Content-Type-Options":"nosniff",
        "Cache-Control":"private, no-store","Content-Security-Policy":"sandbox",
        "Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(row.filename).replaceAll("'","%27"),
      }});
    }
    return json({id:row.id,clauses:JSON.parse(row.clauses!)});
  } catch(error) {return failure(error);}
}

export async function POST(request:Request) {
  try {
    const scope=await context(request);
    requireRole(scope.w.role,["owner","editor"]);
    checkOrigin(request);
    if(request.headers.get("content-type")!=="application/octet-stream") throw new ApiError(415,"Use a binary upload.");
    let name:string;
    try {name=decodeURIComponent(request.headers.get("X-Document-Name")??"");}
    catch {throw new ApiError(400,"Invalid file name.");}
    if([...name].some(char=>char.charCodeAt(0)<32)) throw new ApiError(400,"Invalid file name.");
    const filename=z.string().trim().min(5).max(160).regex(/^[^/\\]+\.(txt|docx|pdf)$/i).parse(name);
    const kind=z.enum(kinds).parse(scope.params.get("kind"));
    const predecessor=scope.params.get("predecessor");
    let revision=1;
    if(predecessor!==null) {
      const parent=await source(scope,predecessor);
      revision=parent.revision+1;
    }
    const bytes=await readUpload(request);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
    const id=crypto.randomUUID();
    const results=await db().batch([
      db().prepare(`INSERT OR IGNORE INTO contract_sources
        (id,workspace_id,project_id,filename,kind,sha256,original,predecessor,revision,status,uploaded_by,created_at,object_key)
        SELECT ?,?,?,?,?,?,?,?,?,'uploaded',?,?,?
        WHERE (SELECT count(*) FROM contract_sources WHERE workspace_id=? AND project_id=?)<50
        AND (? IS NULL OR EXISTS (SELECT 1 FROM contract_sources WHERE workspace_id=? AND project_id=? AND id=?))`)
        .bind(id,...scope.keys,filename,kind,hash,bytes,predecessor,revision,scope.u.email,new Date().toISOString(),destination(...scope.keys,id),...scope.keys,predecessor,...scope.keys,predecessor),
      record(scope.w.id,id,"Document uploaded",scope.u.email,filename+" · SHA-256 "+hash),
    ]);
    if(!results[0].meta.changes) {
      const existing=await db().prepare("SELECT id FROM contract_sources WHERE workspace_id=? AND project_id=? AND sha256=? AND (lease IS NULL OR available_at<=?)")
        .bind(...scope.keys,hash).first<{id:string}>();
      if(existing) return await dispatch(scope,existing.id);
      throw new ApiError(409,"Choose the latest document revision or check the 50-file project limit.");
    }
    return await dispatch(scope,id);
  } catch(error) {return failure(error);}
}

export async function PATCH(request:Request) {
  try {
    const scope=await context(request);
    requireRole(scope.w.role,["owner","editor"]);
    const {id}=z.object({id:z.string().uuid()}).strict().parse(await body(request));
    return json(await processSource(scope.keys,id,scope.u.email,true));
  } catch(error) {return failure(error);}
}

export async function DELETE(request:Request){
  try{
    const scope=await context(request);
    const {w,u,keys}=scope;
    requireRole(w.role,["owner"]);
    const {id,sha256}=z.object({id:z.string().uuid(),sha256:z.string().regex(/^[a-f0-9]{64}$/)}).strict()
      .parse(await body(request));
    const row=await db().prepare("SELECT object_key FROM contract_sources WHERE workspace_id=? AND project_id=? AND id=?")
      .bind(...keys,id).first<{object_key:string|null}>();
    const key=row?.object_key;
    const [removed]=await db().batch([
      db().prepare(`DELETE FROM contract_sources WHERE workspace_id=? AND project_id=? AND id=? AND sha256=? AND (lease IS NULL OR available_at<=?)
        AND NOT EXISTS (SELECT 1 FROM baseline_versions WHERE source_id=contract_sources.id)
        AND NOT EXISTS (SELECT 1 FROM contract_sources child WHERE child.predecessor=contract_sources.id)`)
        .bind(...keys,id,sha256,Date.now()),
      record(w.id,id,"Unused document removed",u.email,"Source and clauses removed from the vault"),
      ...(key?[db().prepare("INSERT INTO object_cleanup(object_key,workspace_id,project_id,created_at) SELECT ?,?,?,? WHERE changes()=1")
        .bind(key,...keys,Date.now())]:[]),
    ]);
    if(!removed.meta.changes)throw new ApiError(409,"Only unused sources without later revisions, retention restrictions or legal holds can be removed. Refresh the vault.");
    if(key){
      try{await cleanup(key);}
      catch{return json({id,pending:true},202);}
    }
    return json({id,pending:false});
  }catch(error){return failure(error);}
}
