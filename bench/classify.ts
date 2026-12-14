import {createHash} from "node:crypto";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {bm25,fuse,algorithm} from "../features/retrieval/rank";
import {miniLM,modelVersion} from "../features/retrieval/model";
import {classify,labels,overall,type Label} from "../features/analysis/domain";
import type {Category,Term} from "../features/contracts/model";
import {dataset} from "./metrics";

type Result={id:string;expected:Label;predicted:Label;gold:string[];cited:string[]};
const digest=(b:Uint8Array)=>createHash("sha256").update(b).digest("hex");
const ratio=(n:number,d:number)=>d?n/d:0;

// Simulate human baseline tagging using clause text only. Never read case labels here.
function category(text:string):Category{
  if(/\b(excluded|excludes|out of scope)\b/i.test(text))return "Exclusion";
  if(/\b(up to|limited to|at most|maximum|rounds of)\b/i.test(text))return "Quantity limit";
  if(/\b(appendix|schedule|annex|policy|restricts|prohibits)\b/i.test(text))return "Other";
  return "Deliverable";
}

async function run(){
  const split=process.argv[2]??"dev";
  const raw=readFileSync("bench/scopechangebench.json");
  const hash=digest(raw);
  if(hash!==readFileSync("bench/dataset.sha256","utf8").trim())throw Error("Dataset hash mismatch");
  const contracts=dataset.parse(JSON.parse(raw.toString())).contracts.filter(c=>c.split===split);
  if(!contracts.length)throw Error("Unknown split");
  const dir="node_modules/@ryanstark24/sfgraph-models/data/";
  const manifest=JSON.parse(readFileSync(dir+"CHECKSUM.json","utf8"));
  const read=(name:string)=>{
    const file=manifest.model_id+"/"+name;
    const bytes=readFileSync(dir+file);
    if(digest(bytes)!==manifest.files[file])throw Error("Invalid model asset");
    return bytes;
  };
  const model=await miniLM(read("onnx/model_quantized.onnx"),JSON.parse(read("tokenizer.json").toString()),
    JSON.parse(read("tokenizer_config.json").toString()));
  const results:Result[]=[];
  try{
    for(const contract of contracts){
      const terms:Term[]=contract.clauses.map(c=>({...c,category:category(c.text),suggestion:"Other",source:contract.family,anchor:c.id}));
      const index=await model.index(terms);
      for(const row of contract.cases){
        const findings=[];
        for(const text of row.items){
          const semantic=(await model.search(index,text)).slice(0,10);
          const candidates=fuse(bm25(terms,text),semantic).slice(0,6);
          findings.push(classify(text,candidates.map(r=>terms.find(t=>t.id===r.id)!),semantic));
        }
        const cited=[...new Set(findings.flatMap(f=>[...f.supporting_evidence,...f.conflicting_evidence]))];
        results.push({id:row.id,expected:row.label,predicted:overall(findings.map(f=>f.classification)),cited,gold:row.gold});
      }
    }
  } finally {await model.release();}
  const metrics=labels.map(label=>{
    const actual=results.filter(r=>r.expected===label).length;
    const predicted=results.filter(r=>r.predicted===label).length;
    const hits=results.filter(r=>r.expected===label&&r.predicted===label).length;
    return {label,actual,predicted,precision:ratio(hits,predicted),recall:ratio(hits,actual),f1:ratio(2*hits,predicted+actual)};
  });
  const correct=results.reduce((n,r)=>n+r.cited.filter(c=>r.gold.includes(c)).length,0);
  const report={hash,split,algorithm,modelVersion,method:"reviewed-term-rules-v2",
    macroF1:metrics.reduce((n,row)=>n+row.f1,0)/labels.length,
    citationPrecision:ratio(correct,results.reduce((n,r)=>n+r.cited.length,0)),
    citationRecall:ratio(correct,results.reduce((n,r)=>n+r.gold.length,0)),
    metrics,results};
  mkdirSync("outputs/scopechangebench",{recursive:true});
  writeFileSync("outputs/scopechangebench/classification-"+split+".json",JSON.stringify(report,null,2)+"\n");
  console.table(metrics);
  console.log("Macro-F1",report.macroF1,"Citation precision",report.citationPrecision,"Citation recall",report.citationRecall);
}
run().catch(e=>{console.error(e);process.exitCode=1;});
