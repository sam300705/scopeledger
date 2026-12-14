import type {Term} from "@/features/contracts/model";
import type {Score} from "./rank";

export function infer(worker:Worker,terms:Term[],query:string,signal:AbortSignal){
  return new Promise<Score[]>((resolve,reject)=>{
    const timer=setTimeout(()=>finish(),60000);
    function finish(scores?:Score[]){
      clearTimeout(timer);
      signal.removeEventListener("abort",cancel);
      worker.onmessage=null;
      worker.onerror=null;
      if(scores)resolve(scores);else reject(new Error("Semantic search unavailable"));
    }
    function cancel(){finish();}
    signal.addEventListener("abort",cancel,{once:true});
    worker.onmessage=({data})=>finish(data.scores);
    worker.onerror=cancel;
    worker.postMessage({terms:terms.map(({id,text})=>({id,text})),query});
  });
}
