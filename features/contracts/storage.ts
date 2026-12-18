import {env} from "cloudflare:workers";
import {ApiError,db} from "@/lib/database";
import {maxBytes} from "./model";

export const bindings=env as {
  PRIVATE_DOCUMENTS?:R2Bucket;
  DOCUMENT_STORAGE?:"d1"|"r2";
  DOCUMENT_BACKGROUND?:string;
  DOCUMENT_QUEUE?:{send:(message:{kind:"drain"})=>Promise<void>};
};
export type Location={workspace_id:string;project_id:string;id:string;object_key:string|null;sha256:string;original:ArrayBuffer};

export function prefix(workspace:string,project:string){
  return "sources/"+encodeURIComponent(workspace)+"/"+encodeURIComponent(project)+"/";
}

function bucket(){
  if(!bindings.PRIVATE_DOCUMENTS)throw new ApiError(503,"Private document storage is unavailable.");
  return bindings.PRIVATE_DOCUMENTS;
}

export function destination(workspace:string,project:string,id:string){
  if((bindings.DOCUMENT_STORAGE??"d1")==="d1")return null;
  if(bindings.DOCUMENT_STORAGE!=="r2")throw new ApiError(503,"Invalid document storage configuration.");
  bucket();
  return prefix(workspace,project)+id;
}

function key(row:Location){
  const expected=prefix(row.workspace_id,row.project_id)+row.id;
  if(row.object_key!==expected)throw new ApiError(503,"Document location mismatch.");
  return expected;
}

async function verified(bytes:ArrayBuffer,hash:string){
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  const actual=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
  if(actual!==hash)throw new ApiError(503,"Document integrity check failed.");
  return bytes;
}

export async function original(row:Location){
  if(!row.object_key)return verified(new Uint8Array(row.original).slice().buffer,row.sha256);
  const object=await bucket().get(key(row));
  if(!object||object.size>maxBytes)throw new ApiError(503,"Original document unavailable.");
  return verified(await object.arrayBuffer(),row.sha256);
}

// D1 holds the upload until its verified object and extraction result can be committed.
export async function stage(row:Location){
  const bytes=await verified(new Uint8Array(row.original).slice().buffer,row.sha256);
  if(row.object_key){
    const saved=await bucket().put(key(row),bytes,{sha256:row.sha256});
    if(!saved)throw new ApiError(503,"Document storage failed.");
    return original(row);
  }
  return bytes;
}

export async function cleanup(objectKey:string){
  await bucket().delete(objectKey);
  if(await bucket().head(objectKey))throw new ApiError(503,"Object removal is still pending.");
  await db().batch([db().prepare("DELETE FROM object_cleanup WHERE object_key=?").bind(objectKey)]);
}

export async function reconcile(workspace:string,project:string){
  const rows=await db().prepare(`SELECT id,object_key,status,clauses FROM contract_sources
    WHERE workspace_id=? AND project_id=?`).bind(workspace,project)
    .all<{id:string;object_key:string|null;status:string;clauses:string|null}>();
  const expected=new Set(rows.results.map(r=>r.object_key).filter(Boolean));
  const missing:string[]=[];
  const invalid:string[]=[];
  let orphaned=0;
  if(bindings.PRIVATE_DOCUMENTS||expected.size){
    const listed=await bucket().list({prefix:prefix(workspace,project),limit:1000});
    if(listed.truncated)throw new ApiError(503,"Too many stored objects. Operator review required.");
    const actual=new Set(listed.objects.map(o=>o.key));
    for(const k of actual)if(!expected.has(k))orphaned++;
    for(const r of rows.results)if(r.object_key&&r.status!=="uploaded"&&!actual.has(r.object_key))missing.push(r.id);
  }
  for(const row of rows.results){
    if(row.status!=="ready")continue;
    try{
      const clauses=JSON.parse(row.clauses??"null");
      if(!Array.isArray(clauses)||!clauses.length||clauses.some((c,i)=>c.source!==row.id||c.id!==row.id+"-"+(i+1)||!c.text||!c.anchor))invalid.push(row.id);
    }catch{invalid.push(row.id);}
  }
  const pending=await db().prepare("SELECT count(*) AS n FROM object_cleanup WHERE workspace_id=? AND project_id=?")
    .bind(workspace,project).first<{n:number}>();
  return {missing,invalid,orphaned,pending:pending?.n??0,uploaded:rows.results.filter(r=>r.status==="uploaded").length};
}
