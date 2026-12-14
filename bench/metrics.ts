import {z} from "zod";

const label=z.enum(["in_scope","out_of_scope","partially_in_scope","ambiguous","insufficient_evidence"]);
const text=z.string().trim().min(1);
export const dataset=z.object({
  synthetic:z.literal(true),version:text,
  contracts:z.array(z.object({
    family:text,split:z.enum(["train","dev","test"]),
    clauses:z.array(z.object({id:text,text})).min(1),
    cases:z.array(z.object({id:text,request:text,items:z.array(text).min(1),
      label,gold:z.array(text),rationale:text,ambiguity:text})).min(1),
  })).min(1),
}).superRefine((data,ctx)=>{
  const families=new Set<string>(),ids=new Set<string>(),splits=new Map<string,string>();
  const issue=(message:string)=>ctx.addIssue({code:"custom",message});
  for(const contract of data.contracts){
    if(families.has(contract.family))issue("Duplicate contract family");
    families.add(contract.family);
    const valid=new Set(contract.clauses.map(c=>c.id));
    if(valid.size!==contract.clauses.length)issue("Duplicate clause ID");
    for(const c of contract.clauses){
      const key=c.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
      if(splits.has(key)&&splits.get(key)!==contract.split)issue("Clause leakage between splits");
      splits.set(key,contract.split);
    }
    for(const row of contract.cases){
      if(ids.has(row.id))issue("Duplicate case");
      ids.add(row.id);
      if(row.gold.some(id=>!valid.has(id))||new Set(row.gold).size!==row.gold.length)issue("Invalid evidence IDs");
      if((row.label==="insufficient_evidence")!==(row.gold.length===0))issue("Missing-evidence label mismatch");
    }
  }
});

export function evaluate(ranked:string[],gold:string[]){
  if(new Set(ranked).size!==ranked.length)throw new Error("Duplicate ranking");
  if(!gold.length)return null;
  const relevant=new Set(gold);
  const recall=(k:number)=>ranked.slice(0,k).filter(id=>relevant.has(id)).length/relevant.size;
  const dcg=(ids:string[])=>ids.slice(0,3).reduce((n,id,i)=>n+(relevant.has(id)?1/Math.log2(i+2):0),0);
  const first=ranked.findIndex(id=>relevant.has(id));
  return {recall1:recall(1),recall3:recall(3),mrr:first<0?0:1/(first+1),ndcg3:dcg(ranked)/dcg(gold)};
}
export type Prediction={id:string;family:string;method:string;ranked:string[];gold:string[];ms:number};
export function summarize(rows:Prediction[]){
  const positives=rows.flatMap(row=>evaluate(row.ranked,row.gold)??[]);
  const negatives=rows.filter(row=>row.gold.length===0);
  const ms=rows.map(r=>r.ms).sort((a,b)=>a-b);
  const mean=(field:keyof typeof positives[number])=>positives.length?
    positives.reduce((s,r)=>s+r[field],0)/positives.length:null;
  return {
    positive:positives.length,negative:negatives.length,
    recall1:mean("recall1"),recall3:mean("recall3"),mrr:mean("mrr"),ndcg3:mean("ndcg3"),
    emptyOnMissing:negatives.length?negatives.filter(r=>!r.ranked.length).length/negatives.length:null,
    p50ms:ms[Math.ceil(ms.length*0.5)-1],p95ms:ms[Math.ceil(ms.length*0.95)-1],
  };
}
