import {authorize,db,failure,json,requireRole} from "@/lib/server";
import {policy} from "@/features/analysis/usage";
import {provider} from "@/features/analysis/provider";

export async function GET(request:Request){
  try{
    const {w}=await authorize(new URL(request.url).searchParams.get("workspace")??"");
    requireRole(w.role,["owner"]);
    const now=Date.now();
    const usage=await db().prepare(`SELECT count(*) attempts,
      count(*) FILTER (WHERE status='completed') completed,
      count(*) FILTER (WHERE status='reserved') reserved,
      count(*) FILTER (WHERE status='failed') failed,
      count(*) FILTER (WHERE status='cancelled') cancelled,
      count(*) FILTER (WHERE actual_micros IS NULL) unpriced,
      coalesce(sum(actual_micros),0) reported,
      coalesce(sum(reserved_micros) FILTER (WHERE actual_micros IS NULL),0) allowance,
      sum(input_tokens) inputs,sum(output_tokens) outputs
      FROM inference_usage WHERE workspace_id=? AND started>?`).bind(w.id,now-3600000).first();
    return json({asOf:new Date(now).toISOString(),configured:!!provider(),limits:policy(),usage});
  }catch(error){return failure(error);}
}
