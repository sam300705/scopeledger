import {z} from "zod";
import {boundary,pageLimit,pageResult} from "@/lib/pagination";
import {lifecycle,update} from "@/features/projects/model";
import {record} from "@/features/contracts/access";
import type {Project} from "@/lib/domain";
import {linkProject} from "@/features/clients/project";
import { authorize,requireRole,db,body,json,failure,audit,ApiError } from "@/lib/server";
import { projectInput } from "@/lib/domain";
export async function POST(request:Request){try{const wid=new URL(request.url).searchParams.get("workspace")||"";const {w,u}=await authorize(wid);requireRole(w.role,["owner","editor"]);const v=projectInput.parse(await body(request));const count=await db().prepare("SELECT COUNT(*) AS n FROM projects WHERE workspace_id=?").bind(wid).first<{n:number}>();if((count?.n||0)>=200)throw new ApiError(409,"This workspace has reached the 200-project pilot limit.");const id=crypto.randomUUID();await db().batch([db().prepare("INSERT INTO projects(id,workspace_id,name,client,client_email,scope,budget,rate,due_date,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,wid,v.name,v.client,v.client_email,v.scope,v.budget,v.rate,v.due_date,new Date().toISOString()),...linkProject(wid,id,v.client,v.client_email,new Date().toISOString()),audit(wid,id,"Project created",u.email,v.name+" — baseline scope recorded")]);return json({id},201);}catch(e){return failure(e);}}

export async function GET(request:Request){
  try{
    const params=new URL(request.url).searchParams;
    const {w}=await authorize(params.get("workspace")??"");
    const limit=pageLimit(params);
    const status=z.enum(["all","current","archived",...lifecycle.options]).parse(params.get("status")??"current");
    const ascending=z.enum(["oldest","newest"]).parse(params.get("sort")??"newest")==="oldest";
    const search=z.string().trim().max(160).parse(params.get("search")??"");
    const filters=["workspace_id=?"];
    const args=[w.id];
    if(status!=="all")filters.push(status==="archived"?"archived_at IS NOT NULL":"archived_at IS NULL");
    if(lifecycle.safeParse(status).success){filters.push("lifecycle=?");args.push(status);}
    if(search){
      filters.push("instr(lower(name || ' ' || client),lower(?))>0");
      args.push(search);
    }
    const cursor=params.get("cursor");
    if(cursor!==null){
      filters.push("(created_at,id) "+(ascending?">":"<")+" (?,?)");
      args.push(...boundary(cursor));
    }
    const order=ascending?"ASC":"DESC";
    const rows=await db().prepare(`SELECT * FROM projects WHERE ${filters.join(" AND ")}
      ORDER BY created_at ${order},id ${order} LIMIT ?`).bind(...args,limit+1).all<Project&{plan:string}>();
    return json(pageResult(rows.results.map(row=>({...row,plan:{lead:"owner",team:[],description:"",milestones:[],...JSON.parse(row.plan)}})),limit));
  }catch(error){return failure(error);}
}

export async function PATCH(request:Request){
  try{
    const params=new URL(request.url).searchParams;
    const {u,w}=await authorize(params.get("workspace")??"");
    requireRole(w.role,["owner","editor"]);
    const v=update.parse(await body(request));
    const keys=[w.id,v.id,v.revision];
    const where=" WHERE workspace_id=? AND id=? AND revision=?";
    const start="UPDATE projects SET revision=revision+1,";
    let statement;
    if(v.action==="edit"){
      const ids=[v.plan.lead,...v.plan.team];
      if(new Set(ids).size!==ids.length)throw new ApiError(400,"Choose each person only once.");
      const members=ids.filter(id=>id!=="owner");
      statement=db().prepare(start+"name=?,rate=?,lifecycle=?,plan=?"+where+`
        AND archived_at IS NULL AND (SELECT count(*) FROM members
        WHERE workspace_id=? AND id IN (SELECT value FROM json_each(?)))=?`)
        .bind(v.name,v.rate,v.lifecycle,JSON.stringify(v.plan),...keys,w.id,JSON.stringify(members),members.length);
    }else{
      requireRole(w.role,["owner"]);
      const archive=v.action==="archive";
      statement=db().prepare(start+"archived_at=?"+where+" AND archived_at IS "+(archive?"NULL":"NOT NULL"))
        .bind(archive?new Date().toISOString():null,...keys);
    }
    const label={edit:"Project updated",archive:"Project archived",restore:"Project restored"}[v.action];
    const detail="Revision "+(v.revision+1)+(v.action==="edit"?" · "+v.name+" · "+v.lifecycle+" · "+v.plan.milestones.length+" milestones":"");
    const [saved]=await db().batch([statement,record(w.id,v.id,label,u.email,detail)]);
    if(!saved.meta.changes)throw new ApiError(409,"Refresh the project and check assigned team members.");
    return json({id:v.id});
  }catch(error){return failure(error);}
}
