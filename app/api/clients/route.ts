import {z} from "zod";
import {ApiError,authorize,body,db,failure,json,requireRole} from "@/lib/server";

const key={id:z.string().min(1).max(160),version:z.number().int().positive()};
const input=z.discriminatedUnion("action",[
  z.object({...key,action:z.literal("preferences"),notes:z.string().trim().max(3000),preferences:z.string().trim().max(1500)}).strict(),
  z.object({...key,action:z.literal("contact"),email:z.string().trim().email().max(254).toLowerCase(),
    name:z.string().trim().min(1).max(100),role:z.string().trim().min(1).max(80),active:z.boolean(),
    decision:z.boolean(),billing:z.boolean(),approval:z.boolean()}).strict()
]);

async function context(request:Request){
  const params=new URL(request.url).searchParams;
  const {w,u}=await authorize(params.get("workspace")??"");
  requireRole(w.role,["owner","editor"]);
  return {params,w,u};
}

export async function GET(request:Request){
  try{
    const {params,w}=await context(request);
    const id=params.get("id");
    if(!id){
      const rows=await db().prepare(`SELECT c.id,c.company,count(p.project_id) AS projects
        FROM clients c LEFT JOIN client_projects p ON p.client_id=c.id
        WHERE c.workspace_id=? GROUP BY c.id ORDER BY c.company,c.id`).bind(w.id).all();
      return json(rows.results);
    }
    const [client,contacts,projects]=await db().batch<Record<string,unknown>>([
      db().prepare("SELECT id,company,notes,preferences,version FROM clients WHERE id=? AND workspace_id=?").bind(id,w.id),
      db().prepare(`SELECT t.email,t.name,t.role,t.active,t.billing,t.decision_maker,t.can_approve,t.principal IS NOT NULL AS verified
        FROM client_contacts t JOIN clients c ON c.id=t.client_id WHERE c.id=? AND c.workspace_id=? ORDER BY t.email`).bind(id,w.id),
      db().prepare(`SELECT p.name FROM projects p JOIN client_projects cp ON p.id=cp.project_id
        WHERE cp.client_id=? AND p.workspace_id=? ORDER BY p.name`).bind(id,w.id)
    ]);
    if(!client.results.length)throw new ApiError(404,"Client unavailable.");
    return json({...client.results[0],contacts:contacts.results,projects:projects.results});
  }catch(e){return failure(e);}
}

export async function PATCH(request:Request){
  try{
    const {w,u}=await context(request);
    const v=input.parse(await body(request));
    const now=new Date().toISOString();
    const statements=[];
    if(v.action==="preferences"){
      statements.push(db().prepare("UPDATE clients SET notes=?,preferences=?,version=version+1 WHERE id=? AND workspace_id=? AND version=?")
        .bind(v.notes,v.preferences,v.id,w.id,v.version));
    }else{
      requireRole(w.role,["owner"]);
      const decision=Number(v.active&&v.decision);
      const billing=Number(v.active&&v.billing);
      statements.push(
        db().prepare(`INSERT INTO client_contacts(id,client_id,email,name,role,active,decision_maker,billing,can_approve,created_at)
          SELECT ?,id,?,?,?,?,?,?,?,? FROM clients WHERE id=? AND workspace_id=? AND version=?
          AND (EXISTS(SELECT 1 FROM client_contacts WHERE client_id=? AND email=?)
            OR (SELECT count(*) FROM client_contacts WHERE client_id=?)<50)
          ON CONFLICT(client_id,email) DO UPDATE SET name=excluded.name,role=excluded.role,
          active=excluded.active,decision_maker=excluded.decision_maker,billing=excluded.billing,
          can_approve=excluded.can_approve,principal=CASE WHEN excluded.active=0 THEN NULL ELSE principal END`)
          .bind(crypto.randomUUID(),v.email,v.name,v.role,Number(v.active),decision,billing,Number(v.active&&v.approval),
            now,v.id,w.id,v.version,v.id,v.email,v.id),
        db().prepare("UPDATE clients SET version=version+1 WHERE id=? AND workspace_id=? AND changes()=1").bind(v.id,w.id)
      );
    }
    const event=crypto.randomUUID();
    statements.push(db().prepare(`INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at)
      SELECT ?,?,?,?,?,?,? WHERE changes()=1`)
      .bind(event,w.id,v.id,v.action==="preferences"?"Client preferences updated":"Client contact updated",u.email,
        v.action==="preferences"?"Revision "+(v.version+1):v.email+" · "+(v.active?"active":"inactive"),now));
    if(v.action==="contact"&&v.active&&(v.billing||v.decision)){
      statements.push(db().prepare(`UPDATE client_contacts SET
        decision_maker=CASE WHEN ? THEN 0 ELSE decision_maker END,
        billing=CASE WHEN ? THEN 0 ELSE billing END
        WHERE client_id=? AND email<>? AND changes()=1`).bind(Number(v.decision),Number(v.billing),v.id,v.email));
    }
    const [first]=await db().batch(statements);
    if(!first.meta.changes)throw new ApiError(409,"Refresh client details or check the 50-contact limit.");
    return json({id:v.id});
  }catch(e){return failure(e);}
}
