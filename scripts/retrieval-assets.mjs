import {createHash} from "node:crypto";
import {readFile,writeFile,mkdir,copyFile} from "node:fs/promises";
import {build} from "esbuild";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const pkg=root+"node_modules/@ryanstark24/sfgraph-models/";
const ort=root+"node_modules/onnxruntime-web/dist/";
const out=root+"public/retrieval-v1/";
await mkdir(out,{recursive:true});
const {files,model_id}=JSON.parse(await readFile(pkg+"data/CHECKSUM.json","utf8"));
for(const [name,dest] of [["onnx/model_quantized.onnx","model.onnx"],["tokenizer.json","tokenizer.json"],["tokenizer_config.json","tokenizer_config.json"]]){
  const path=model_id+"/"+name;
  const data=await readFile(pkg+"data/"+path);
  if(createHash("sha256").update(data).digest("hex")!==files[path])throw Error("Model checksum failed for "+path);
  await writeFile(out+dest,data);
}
await copyFile(pkg+"NOTICE",out+"NOTICE.txt");
await copyFile(pkg+"THIRD_PARTY_LICENSES/all-MiniLM-L6-v2/LICENSE",out+"LICENSE.txt");
await copyFile(ort+"ort-wasm-simd-threaded.wasm",out+"runtime.wasm");
await copyFile(ort+"ort-wasm-simd-threaded.mjs",out+"ort-wasm-simd-threaded.mjs");
await build({entryPoints:[root+"features/retrieval/worker.ts"],bundle:true,format:"esm",platform:"browser",
  alias:{"onnxruntime-web":ort+"ort.wasm.bundle.min.mjs"},minify:true,outfile:out+"search.js"});
await copyFile(root+"scripts/onnxruntime-license.txt",out+"ONNX-LICENSE.txt");
await copyFile(root+"node_modules/@huggingface/tokenizers/LICENSE",out+"TOKENIZERS-LICENSE.txt");
