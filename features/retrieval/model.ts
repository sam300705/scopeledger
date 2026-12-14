import {Tokenizer} from "@huggingface/tokenizers";
import * as ort from "onnxruntime-web";
import {rankVectors,type Passage} from "./rank";

export const modelVersion="Xenova/all-MiniLM-L6-v2:afdb6f1a";
export async function miniLM(model:Uint8Array,vocab:object,config:object,wasm?:ArrayBuffer) {
  ort.env.wasm.numThreads=1;
  if(wasm)ort.env.wasm.wasmBinary=wasm;
  const tokenizer=new Tokenizer(vocab,config);
  const session=await ort.InferenceSession.create(model,{executionProviders:["wasm"]});
  async function embed(text:string) {
    const ids=tokenizer.encode(text,{add_special_tokens:false}).ids;
    const vectors:Float32Array[]=[];
    // Preserve long passages with 32 overlapping WordPieces. CLS and SEP belong to this pinned vocabulary.
    for(let start=0;start<ids.length;start+=222) {
      const words=[101,...ids.slice(start,start+254),102];
      const length=words.length;
      const input=(values:number[])=>new ort.Tensor("int64",BigInt64Array.from(values,BigInt),[1,length]);
      const outputs=await session.run({input_ids:input(words),attention_mask:input(words.map(()=>1)),
        token_type_ids:input(words.map(()=>0))});
      const tensor=outputs.last_hidden_state;
      const data=tensor.data as Float32Array;
      if(data.length!==384*length)throw new Error("Unexpected model output");
      // No padding. Normalizing the sum is equivalent to normalizing the mean.
      const vector=new Float32Array(384);
      for(let i=0;i<data.length;i++)vector[i%384]+=data[i];
      tensor.dispose();
      const norm=Math.hypot(...vector);
      if(!Number.isFinite(norm)||!norm)throw new Error("Invalid embedding");
      vectors.push(vector.map(x=>x/norm));
      if(start+254>=ids.length)break;
    }
    return vectors;
  }
  return {
    async index(passages:Passage[]){
      const result=new Map<string,Float32Array[]>();
      for(const clause of passages)result.set(clause.id,await embed(clause.text));
      return result;
    },
    async search(index:Map<string,Float32Array[]>,query:string) {
      return rankVectors(index,await embed(query));
    },
    release:()=>session.release(),
  };
}
