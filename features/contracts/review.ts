import {z} from "zod";
import {date} from "@/lib/domain";
import {ApiError} from "@/lib/server";
import {categories,type Clause,type Snapshot,type Term} from "./model";

export const reviewInput=z.object({
  draft:z.string().uuid().optional(), source:z.string().uuid(), parent:z.string().uuid().nullable(),
  version:z.number().int().positive(), revision:z.number().int().min(0),
  effective:date,reason:z.string().trim().min(5).max(500),
  decisions:z.array(z.object({
    category:z.union([z.enum(categories),z.literal("Ignore")]),
    replaces:z.string().max(44).optional(),
  }).strict()).max(150),
  retired:z.array(z.string().max(44)).max(150),
}).strict().refine(v=>v.revision===0 ? !v.draft : !!v.draft,"Draft ID and revision must agree.");

export function review(input:z.infer<typeof reviewInput>,clauses:Clause[],prior:Term[]): Snapshot {
  if(clauses.length!==input.decisions.length) throw new ApiError(400,"Review every extracted clause.");
  const remaining=new Map(prior.map(term=>[term.id,term]));
  const removed=(id:string)=>{
    if(!remaining.delete(id)) throw new ApiError(400,"Choose each superseded term only once.");
  };
  input.retired.forEach(removed);
  const added:Term[]=[], ignored:string[]=[];
  clauses.forEach((clause,index)=>{
    const {category,replaces}=input.decisions[index];
    if(category==="Ignore") {
      if(replaces) throw new ApiError(400,"An ignored clause cannot replace a term.");
      ignored.push(clause.id);
    } else {
      if(replaces) removed(replaces);
      added.push({...clause,category,replaces});
    }
  });
  if(!added.length) throw new ApiError(400,"Include at least one clause from this source.");
  const terms=[...remaining.values(),...added];
  if(terms.length>150 || terms.reduce((n,t)=>n+t.text.length,0)>60000)
    throw new ApiError(413,"A published baseline supports 150 terms and 60,000 characters.");
  return {terms,ignored,retired:input.retired};
}
