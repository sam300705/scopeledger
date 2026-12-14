import {createHash} from "node:crypto";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {algorithm,bm25,fuse,order,settings,tokens} from "../features/retrieval/rank";
import {miniLM,modelVersion} from "../features/retrieval/model";
import {dataset,summarize,type Prediction} from "./metrics";

const hash=(data:string|Uint8Array)=>createHash("sha256").update(data).digest("hex");
const methods=["E0-overlap","E1-bm25","E2-minilm","E3-rrf"] as const;
async function run(){
  const split=process.argv[2]??"dev";
  const raw=readFileSync("bench/scopechangebench.json","utf8");
  const data=dataset.parse(JSON.parse(raw));
  if(hash(raw)!==readFileSync("bench/dataset.sha256","utf8").trim())
    throw Error("Dataset differs from frozen manifest. Version and review changes before evaluation.");
  const contracts=data.contracts.filter(c=>c.split===split);
  if(!contracts.length)throw Error("Use train, dev or test");
  const dir="node_modules/@ryanstark24/sfgraph-models/data/";
  const manifest=JSON.parse(readFileSync(dir+"CHECKSUM.json","utf8"));
  const read=(name:string)=>{
    const file=manifest.model_id+"/"+name;
    const bytes=readFileSync(dir+file);
    if(hash(bytes)!==manifest.files[file])throw Error("Invalid model asset");
    return bytes;
  };
  const model=await miniLM(read("onnx/model_quantized.onnx"),JSON.parse(read("tokenizer.json").toString()),
    JSON.parse(read("tokenizer_config.json").toString()));
  const predictions:Prediction[]=[];
  const baselines=[];
  try {
    for(const contract of contracts){
      const start=performance.now();
      const index=await model.index(contract.clauses);
      baselines.push({family:contract.family,sha256:hash(JSON.stringify(contract.clauses)),indexMs:performance.now()-start});
      for(const row of contract.cases){
        for(const method of methods){
          const begin=performance.now();
          let ranked:string[];
          if(method==="E0-overlap"){
            const q=new Set(tokens(row.request));
            ranked=order(contract.clauses.map(c=>({id:c.id,
              score:[...new Set(tokens(c.text))].filter(word=>q.has(word)).length})).filter(r=>r.score>0)).map(r=>r.id);
          } else {
            const lexical=method==="E2-minilm"?[]:bm25(contract.clauses,row.request);
            const semantic=method==="E1-bm25"?[]:await model.search(index,row.request);
            ranked=fuse(lexical,semantic).map(r=>r.id);
          }
          predictions.push({family:contract.family,id:row.id,gold:row.gold,method,ranked,ms:performance.now()-begin});
        }
      }
    }
  } finally {await model.release();}
  const metrics=Object.fromEntries(methods.map(m=>[m,summarize(predictions.filter(p=>p.method===m))]));
  const report={dataset:data.version,sha256:hash(raw),split,algorithm,settings,modelVersion,
    runtime:process.version,lockfile:hash(readFileSync("pnpm-lock.yaml")),baselines,metrics,predictions};
  mkdirSync("outputs/scopechangebench",{recursive:true});
  writeFileSync("outputs/scopechangebench/"+split+".json",JSON.stringify(report,null,2)+"\n");
  console.table(metrics);
}
run().catch(error=>{console.error(error);process.exitCode=1;});
