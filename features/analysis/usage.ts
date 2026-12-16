import {env} from "cloudflare:workers";
import {ApiError,db} from "@/lib/database";
import {z} from "zod";

const count=z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(10000));
const micros=z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(1000000000));
const config=z.object({
  CLASSIFIER_HOURLY_LIMIT:count.default("30"),
  CLASSIFIER_USER_LIMIT:count.default("15"),
  CLASSIFIER_BUDGET_MICROS:micros.default("0"),
  CLASSIFIER_CALL_MICROS:micros.default("0"),
  CLASSIFIER_OFFLINE:z.enum(["true","false"]).default("false"),
}).refine(v=>v.CLASSIFIER_BUDGET_MICROS===0||v.CLASSIFIER_CALL_MICROS>0);

export function policy(){
  const result=config.safeParse(env);
  return result.success?result.data:null;
}

export type Usage={input_tokens:number;output_tokens:number;cost_micros?:number};

export async function reserve(workspace:string,actor:string,change:string,sequence:number){
  const limits=policy();
  if(!limits||limits.CLASSIFIER_OFFLINE==="true")throw new ApiError(503,"Provider offline or configuration invalid.");
  const id=crypto.randomUUID(),now=Date.now();
  const cost=limits.CLASSIFIER_CALL_MICROS;
  const [result]=await db().batch([db().prepare(`INSERT INTO inference_usage
    (id,workspace_id,actor,change_id,sequence,started,status,reserved_micros)
    SELECT ?,?,?,?,?,?,'reserved',?
    WHERE NOT EXISTS (SELECT 1 FROM analysis_runs WHERE change_id=? AND sequence>=?)
    AND NOT EXISTS (SELECT 1 FROM inference_usage WHERE change_id=? AND sequence=? AND status='reserved' AND started>?)
    AND (SELECT count(*) FROM inference_usage WHERE workspace_id=? AND status='failed' AND started>?)<3
    AND (SELECT count(*) < ? AND count(*) FILTER (WHERE actor=?) < ?
      AND coalesce(sum(coalesce(actual_micros,reserved_micros)),0)+?<=?
      FROM inference_usage WHERE workspace_id=? AND started>?)`)
    .bind(id,workspace,actor,change,sequence,now,cost,change,sequence,change,sequence,now-60000,
      workspace,now-60000,limits.CLASSIFIER_HOURLY_LIMIT,actor,limits.CLASSIFIER_USER_LIMIT,
      cost,limits.CLASSIFIER_BUDGET_MICROS,workspace,now-3600000)]);
  if(!result.meta.changes)throw new ApiError(429,"Model busy, temporarily paused or at its limit. Refresh or use local review.");
  return {id,cost};
}

export function settle(id:string,status:"failed"|"completed"|"cancelled",model?:string,usage?:Usage){
  return db().prepare(`UPDATE inference_usage SET status=?,model=?,input_tokens=?,output_tokens=?,actual_micros=?
    WHERE id=? AND status='reserved'`)
    .bind(status,model??null,usage?.input_tokens??null,usage?.output_tokens??null,usage?.cost_micros??null,id);
}
