import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {miniLM} from "../features/retrieval/model";
import type {Category} from "../features/contracts/model";
import {dataset} from "./metrics";

const digest=(b:Uint8Array)=>createHash("sha256").update(b).digest("hex");
// Simulate human baseline tagging using clause text only. Never read case labels here.
export function category(text:string):Category{
  if(/\b(excluded|excludes|out of scope)\b/i.test(text))return "Exclusion";
  if(/\b(up to|limited to|at most|maximum|rounds of)\b/i.test(text))return "Quantity limit";
  if(/\b(appendix|schedule|annex|policy|restricts|prohibits)\b/i.test(text))return "Other";
  return "Deliverable";
}

export async function fixture(){
  const raw=readFileSync("bench/scopechangebench.json");
  const hash=digest(raw);
  if(hash!==readFileSync("bench/dataset.sha256","utf8").trim())throw Error("Dataset hash mismatch");
  const contracts=dataset.parse(JSON.parse(raw.toString())).contracts;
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
  return {contracts,hash,model};
}
