import {miniLM} from "./model";
import type {Passage} from "./rank";

async function load(name:string){
  const response=await fetch(new URL(name,self.location.href));
  if(!response.ok)throw new Error("Missing local model asset");
  return response;
}
async function create() {
  const [model,vocab,config,wasm]=await Promise.all([
    load("model.onnx").then(r=>r.arrayBuffer()),load("tokenizer.json").then(r=>r.json() as Promise<object>),
    load("tokenizer_config.json").then(r=>r.json() as Promise<object>),load("runtime.wasm").then(r=>r.arrayBuffer()),
  ]);
  return miniLM(new Uint8Array(model),vocab,config,wasm);
}
const encoder=create();
// One worker per mounted organization/project/version. No persistent cache or cross-version reuse.
let index:Map<string,Float32Array[]>|undefined;
self.onmessage=async ({data}:{data:{terms:Passage[];query:string}})=>{
  try {
    const model=await encoder;
    index??=await model.index(data.terms);
    self.postMessage({scores:await model.search(index,data.query)});
  } catch {self.postMessage({error:true});}
};
