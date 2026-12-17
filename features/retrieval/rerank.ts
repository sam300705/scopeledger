import {order,type Hit,type Score} from "./rank";

export function features(hit:Hit,semantic:Score[]){
  return [1,hit.keyword?1/hit.keyword:0,hit.semantic?1/hit.semantic:0,
    semantic.find(c=>c.id===hit.id)?.score??0,Number(!!hit.keyword&&!!hit.semantic)];
}

export function rerank(hits:Hit[],semantic:Score[],weights:number[]){
  if(weights.length!==5||!weights.every(Number.isFinite))throw Error("Invalid relevance model");
  return order(hits.map(hit=>({...hit,score:features(hit,semantic).reduce((n,x,i)=>n+x*weights[i],0)})));
}
