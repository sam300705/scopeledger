import {z} from "zod";
import {ApiError} from "@/lib/server";
import {categories} from "./filters";

export function eventFilters(params:URLSearchParams,workspace:string){
  const filters=["workspace_id = ?"];
  const values=[workspace];
  const fields=z.object({
    search:z.string().trim().max(200),actor:z.string().trim().max(254),
    project:z.string().max(200),category:z.string().max(40),
    from:z.string().date().or(z.literal("")),to:z.string().date().or(z.literal("")),
  }).parse(Object.fromEntries(["search","actor","project","category","from","to"].map(k=>[k,params.get(k)??""])));
  const {search,actor,project,category,from,to}=fields;
  if(from&&to&&from>to)throw new ApiError(400,"Invalid date range.");
  if(from){filters.push("created_at >= ?");values.push(from+"T00:00:00.000Z");}
  if(to){filters.push("created_at <= ?");values.push(to+"T23:59:59.999Z");}
  if(actor){filters.push("lower(actor)=lower(?)");values.push(actor);}
  if(search){
    filters.push("instr(lower(action||' '||detail||' '||entity_id||' '||actor),lower(?))>0");
    values.push(search);
  }
  if(category){
    if(!Object.hasOwn(categories,category))throw new ApiError(400,"Unknown event category.");
    const prefixes=categories[category as keyof typeof categories];
    filters.push("("+prefixes.map(()=>"action LIKE ?").join(" OR ")+")");
    values.push(...prefixes.map(s=>s+"%"));
  }
  if(project){
    filters.push(`(((action LIKE 'Project %' OR action LIKE 'Legal hold%' OR action='Evidence export') AND entity_id=?) OR entity_id IN (
      SELECT id FROM changes WHERE workspace_id=? AND project_id=?
      UNION ALL SELECT id FROM contract_sources WHERE workspace_id=? AND project_id=?
      UNION ALL SELECT id FROM retired_sources WHERE workspace_id=? AND project_id=?
      UNION ALL SELECT id FROM baseline_versions WHERE workspace_id=? AND project_id=?
    ))`);
    values.push(project,workspace,project,workspace,project,workspace,project,workspace,project);
  }
  const entity=params.get("entity");
  if(entity!==null){
    if(!entity||entity.length>200)throw new ApiError(400,"Invalid entity.");
    filters.push("entity_id = ?");values.push(entity);
  }
  return {filters,values};
}
