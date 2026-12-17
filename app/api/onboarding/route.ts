import {authorize,db,failure,json,requireRole} from "@/lib/server";

// Historical milestones across the organization. Each result is a flag, never a balance.
export async function GET(request:Request){
  try{
    const {w,u}=await authorize(new URL(request.url).searchParams.get("workspace")??"");
    requireRole(w.role,["owner"]);
    const steps=await db().prepare(`SELECT
      1 AS organization,
      EXISTS(SELECT 1 FROM clients WHERE workspace_id=w.id) AS client,
      EXISTS(SELECT 1 FROM projects WHERE workspace_id=w.id) AS project,
      EXISTS(SELECT 1 FROM contract_sources WHERE workspace_id=w.id AND status='ready') AS agreement,
      EXISTS(SELECT 1 FROM baseline_versions WHERE workspace_id=w.id) AS extraction,
      EXISTS(SELECT 1 FROM baseline_versions WHERE workspace_id=w.id AND published_at IS NOT NULL) AS baseline,
      EXISTS(SELECT 1 FROM changes WHERE workspace_id=w.id AND baseline_id IS NOT NULL) AS request,
      EXISTS(SELECT 1 FROM analysis_runs WHERE workspace_id=w.id) AS analysis,
      EXISTS(SELECT 1 FROM analysis_runs a JOIN analysis_reviews r ON r.analysis_id=a.id WHERE a.workspace_id=w.id) AS review,
      EXISTS(SELECT 1 FROM estimates WHERE workspace_id=w.id) AS estimate,
      EXISTS(SELECT 1 FROM proposals WHERE workspace_id=w.id) AS proposal,
      EXISTS(SELECT 1 FROM proposals d JOIN proposal_issues i ON i.proposal_id=d.id WHERE d.workspace_id=w.id) AS issued,
      EXISTS(SELECT 1 FROM events WHERE workspace_id=w.id AND action='Client viewed proposal') AS opened,
      EXISTS(SELECT 1 FROM proposals d JOIN proposal_responses r ON r.proposal_id=d.id
        WHERE d.workspace_id=w.id AND r.action IN ('approved','rejected')) AS decision,
      EXISTS(SELECT 1 FROM changes WHERE workspace_id=w.id AND status='delivered') AS delivery,
      EXISTS(SELECT 1 FROM ledger WHERE workspace_id=w.id AND json_extract(entry,'$.entry.kind')='issue') AS invoice,
      EXISTS(SELECT 1 FROM ledger WHERE workspace_id=w.id AND json_extract(entry,'$.entry.kind')='payment') AS payment
      FROM workspaces w WHERE w.id=?`).bind(w.id).first();
    return json({steps,portal:u.provider==="oidc"});
  }catch(error){return failure(error);}
}
