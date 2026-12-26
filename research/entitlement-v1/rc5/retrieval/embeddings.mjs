import {Worker} from 'node:worker_threads';
import {createHash} from 'node:crypto';
export const version='MiniLM-afdb6f1a-da0e7993-mean256-v1';
let worker;
export function shutdown(){worker?.terminate();worker=null;}
export function encoder(scope){
 if(typeof scope!=='string'||!scope)throw new TypeError('scope');
 const cache=new Map();
 const key=text=>createHash('sha256').update(JSON.stringify([version,scope,text])).digest('hex');
 function encode(texts){
   const ids=texts.map(key),pending=new Map(),results=new Map();
   ids.forEach((id,i)=>{
     if(cache.has(id))results.set(id,cache.get(id));else pending.set(id,texts[i]);
   });
   if(pending.size){
     if(!worker){
       worker=new Worker(new URL('worker.mjs',import.meta.url),{execArgv:[]});
       worker.unref();
     }
     const buffer=new SharedArrayBuffer(4+pending.size*384*4);
     const state=new Int32Array(buffer,0,1);
     worker.postMessage({texts:[...pending.values()],buffer});
     Atomics.wait(state,0,0,60000);
     if(Atomics.load(state,0)!==1){shutdown();throw Error('Embedding unavailable. Verify retrieval/setup.sh and SL5_HOME.');}
     let offset=4;
     for(const id of pending.keys()){
       const v=new Float32Array(buffer,offset,384).slice();offset+=1536;
       if(!v.every(Number.isFinite))throw Error('MODEL_OUTPUT');
       if(cache.size>=8192)cache.delete(cache.keys().next().value);
       cache.set(id,v);results.set(id,v);
     }
   }
   return ids.map(id=>results.get(id).slice());
 }
 return {encode,clear:()=>cache.clear(),count:()=>cache.size};
}
export function cosine(a,b){
 let dot=0;for(let i=0;i<384;i++)dot+=a[i]*b[i];
 return dot;
}
