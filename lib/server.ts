import { currentAccount, settings } from "@/features/auth/session";
import { chatGPTSitesIdentityProvider } from "./identity";
import { ZodError } from "zod";
import type { Role } from "./domain";
import {ApiError,db} from "./database";
export {ApiError,db};
export async function identity(){
  const user = settings().mode === "sites" ? await chatGPTSitesIdentityProvider.getUser() : await currentAccount();
  if (!user) throw new ApiError(401,"Sign in to access your organizations.");
  return user;
}

type Actor = Awaited<ReturnType<typeof identity>>;
type Organization = {timezone:string;id:string;name:string;currency:string;demo:number;role:Role};

export function realm(user:Actor) {
  return user.provider==="oidc" ? "oidc" : "sites";
}

export function organizations(user:Actor, id?:string) {
  const member = user.provider==="oidc" ? "m.principal=?" : "m.principal IS NULL AND m.email=?";
  return db().prepare(`SELECT w.id,w.name,w.currency,w.demo,w.timezone,w.brand,w.monogram,w.settings_version,
    CASE WHEN w.owner_id=? THEN 'owner' ELSE m.role END AS role
    FROM workspaces w LEFT JOIN members m ON m.workspace_id=w.id AND ${member}
    WHERE w.archived_at IS NULL AND w.auth_mode=? AND (w.owner_id=? OR m.id IS NOT NULL)
    ${id===undefined?"":"AND w.id=?"} ORDER BY w.created_at DESC,w.id DESC`)
    .bind(user.userId,user.provider==="oidc"?user.userId:user.email,realm(user),user.userId,
      ...(id===undefined?[]:[id]));
}

export async function authorize(id:string){
  const u=await identity();
  const w=await organizations(u,id).first<Organization>();
  if(!w)throw new ApiError(404,"Organization not found or access was removed.");
  return {u,w};
}
export function requireRole(role:Role,roles:Role[]){if(!roles.includes(role))throw new ApiError(403,"Your workspace role does not allow this action.");}
export function checkOrigin(request:Request){const origin=request.headers.get("origin");
 const config = settings();
 if(config.mode==="oidc" && (origin!==config.origin || new URL(request.url).origin!==config.origin))
   throw new ApiError(403,"Use the organization application origin.");
 if(origin&&origin!==new URL(request.url).origin)throw new ApiError(403,"Cross-origin changes are not allowed.");if(request.headers.get("sec-fetch-site")==="cross-site")throw new ApiError(403,"Cross-site changes are not allowed.");}
// One UTF-16 code unit takes at most three UTF-8 bytes. Preserve the existing
// character limit for multilingual text while bounding the stream before parsing.
const jsonUnits=30_000;
export async function body(request:Request){
  checkOrigin(request);
  const media=request.headers.get("content-type")?.split(";",1)[0].trim().toLowerCase();
  if(media!=="application/json")throw new ApiError(415,"Use JSON for this request.");
  const oversized=()=>new ApiError(413,"This request is too large.");
  if(Number(request.headers.get("content-length"))>jsonUnits*3)throw oversized();
  const reader=request.body?.getReader();
  if(!reader)throw new ApiError(400,"Invalid JSON.");
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let raw="",bytes=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>jsonUnits*3)throw oversized();
      raw+=decoder.decode(value,{stream:true});
      if(raw.length>jsonUnits)throw oversized();
    }
    raw+=decoder.decode();
    if(raw.length>jsonUnits)throw oversized();
    return JSON.parse(raw);
  }catch(error){
    void reader.cancel().catch(()=>{});
    if(error instanceof ApiError)throw error;
    throw new ApiError(400,"Invalid JSON.");
  }finally{
    reader.releaseLock();
  }
}
export function audit(workspace:string,entity:string,action:string,actor:string,detail:string){return db().prepare("INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),workspace,entity,action,actor,detail,new Date().toISOString());}
export function json(data:unknown,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});}
export function failure(error:unknown){if(error instanceof ZodError)return json({error:error.issues.map(x=>`${x.path.join('.')}: ${x.message}`).join("; ")},400);if(error instanceof ApiError)return json({error:error.message},error.status);const reference = crypto.randomUUID();
 console.error(JSON.stringify({event:"operation_failed",status:503,reference}));
 return json({reference,error:"We could not save or load these records. Your input is still here; please try again."},503);}
