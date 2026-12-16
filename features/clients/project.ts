import {db} from "@/lib/server";

// Keep original project text as a historical snapshot. An unverified contact
// supplied during project creation receives no decision rights.
export function linkProject(workspace:string,project:string,company:string,email:string,now:string){
  const mailbox=email.trim().toLowerCase();
  const match=`SELECT c.id FROM clients c JOIN client_contacts t ON t.client_id=c.id
    WHERE c.workspace_id=? AND c.company=? AND t.email=? ORDER BY c.created_at,c.id LIMIT 1`;
  return [
    db().prepare(`INSERT INTO clients(id,workspace_id,company,created_at)
      SELECT ?,?,?,? WHERE NOT EXISTS (${match})`)
      .bind(project,workspace,company,now,workspace,company,mailbox),
    db().prepare(`INSERT INTO client_contacts(id,client_id,email,created_at)
      SELECT ?,?,?,? WHERE changes()=1`).bind(project,project,mailbox,now),
    db().prepare(`INSERT INTO client_projects(project_id,client_id) VALUES (?,(${match}))`)
      .bind(project,workspace,company,mailbox),
  ];
}
