import type {Clause,Snapshot} from "@/features/contracts/model";
import {ApiError,db} from "@/lib/server";

export async function verifyEvidence(keys:readonly [string,string],version:string,ids:string[]) {
    const row=await db().prepare(`SELECT decisions FROM baseline_versions
      WHERE workspace_id=? AND project_id=? AND id=? AND published_at IS NOT NULL`)
      .bind(...keys,version).first<{decisions:string}>();
    if(!row)throw new ApiError(404,"Published baseline unavailable.");
    const snapshot:Snapshot=JSON.parse(row.decisions);
    const byId=new Map(snapshot.terms.map(term=>[term.id,term]));
    const conflict=()=>new ApiError(409,"Evidence changed or cannot be verified. Refresh the vault.");
    const terms=ids.map(id=>{
      const term=byId.get(id);
      if(!term)throw conflict();
      return term;
    });
    if(!terms.length)return [];
    const sources=await db().prepare(`SELECT id,filename,revision,sha256,clauses FROM contract_sources
      WHERE workspace_id=? AND project_id=? AND status='ready'
      AND id IN (SELECT value FROM json_each(?))`)
      .bind(...keys,JSON.stringify(terms.map(t=>t.source)))
      .all<{id:string;filename:string;revision:number;sha256:string;clauses:string}>();
    const verified=new Map(sources.results.map(({clauses,...file})=>[file.id,{
      file,clauses:JSON.parse(clauses) as Clause[],
    }]));
    const items=terms.map(term=>{
      const source=verified.get(term.source);
      const clause=source?.clauses.find(c=>c.id===term.id);
      if(!source||!clause||clause.source!==term.source||clause.anchor!==term.anchor||clause.text!==term.text)
        throw conflict();
      return {...term,file:source.file};
    });
    return items;
}
