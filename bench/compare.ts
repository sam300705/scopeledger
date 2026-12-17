import {writeFileSync,mkdirSync} from "node:fs";
import {fixture,category} from "./fixture";
import {classify,labels,overall,type Label} from "../features/analysis/domain";
import {features,rerank} from "../features/retrieval/rerank";
import {bm25,fuse} from "../features/retrieval/rank";
import {modelVersion} from "../features/retrieval/model";
import {evaluate} from "./metrics";
import type {Term} from "../features/contracts/model";

type Example={x:number[];y:number};
function fit(rows:Example[]){
  if(!rows.some(r=>r.y===1)||!rows.some(r=>r.y===0))throw Error("Both classes required");
  const weights=[0,0,0,0,0];
  for(let step=0;step<800;step++){
    const gradient=weights.map((w,j)=>j?0.01*w:0);
    for(const {x,y} of rows){
      const score=x.reduce((s,v,j)=>s+v*weights[j],0);
      const error=1/(1+Math.exp(-score))-y;
      x.forEach((v,j)=>gradient[j]+=v*error/rows.length);
    }
    weights.forEach((_,j)=>weights[j]-=0.4*gradient[j]);
  }
  return weights;
}

const methods=["M0","M1","M2","M3","M4"] as const;
type Prediction={id:string;method:string;expected:Label;predicted:Label;gold:string[];cited:string[];ranked:string[][];retrieved:string[]};
const ratio=(n:number,d:number)=>d?n/d:0;
function metrics(rows:Prediction[]){
  const perClass=labels.map(label=>{
    const actual=rows.filter(r=>r.expected===label).length;
    const predicted=rows.filter(r=>r.predicted===label).length;
    const correct=rows.filter(r=>r.expected===label&&r.predicted===label).length;
    return {label,recall:ratio(correct,actual),f1:ratio(2*correct,actual+predicted)};
  });
  const hit=rows.reduce((s,r)=>s+r.cited.filter(id=>r.gold.includes(id)).length,0);
  const recall=rows.flatMap(row=>evaluate(row.retrieved,row.gold)?.recall3??[]);
  return {macroF1:perClass.reduce((s,c)=>s+c.f1,0)/labels.length,inScopeRecall:perClass[0].recall,
    accuracy:ratio(rows.filter(r=>r.expected===r.predicted).length,rows.length),
    citationPrecision:ratio(hit,rows.reduce((s,r)=>s+r.cited.length,0)),
    citationRecall:ratio(hit,rows.reduce((s,r)=>s+r.gold.length,0)),
    recall3:rows[0].method==="M0"?null:ratio(recall.reduce((s,v)=>s+v,0),recall.length)};
}

async function run(){
  const split=process.argv[2]??"dev";
  if(!["dev","test"].includes(split))throw Error("Choose dev or test");
  const {contracts,model,hash}=await fixture();
  const train=contracts.filter(c=>c.split==="train");
  const samples:Example[]=[];
  const predictions:Prediction[]=[];
  try{
    for(const c of train){
      const index=await model.index(c.clauses);
      for(const row of c.cases){
        const semantic=await model.search(index,row.request);
        const hits=fuse(bm25(c.clauses,row.request),semantic);
        for(const hit of hits)samples.push({x:features(hit,semantic),y:Number(row.gold.includes(hit.id))});
      }
    }
    const weights=fit(samples);
    for(const c of contracts.filter(c=>c.split===split)){
      const terms:Term[]=c.clauses.map(t=>({...t,source:c.family,anchor:t.id,category:category(t.text),suggestion:"Other"}));
      const index=await model.index(terms);
      for(const row of c.cases){
        const queries=await Promise.all([row.request,...row.items].map(async text=>{
          const semantic=await model.search(index,text);
          const keyword=bm25(terms,text);
          const hits=fuse(keyword,semantic);
          return {text,semantic,M0:terms,M1:keyword,M2:semantic,M3:hits,M4:rerank(hits,semantic,weights)};
        }));
        for(const method of methods){
          const ranked=queries.slice(1).map(q=>q[method].slice(0,method==="M0"?terms.length:3).map(t=>t.id));
          const findings=queries.slice(1).map((q,i)=>classify(q.text,ranked[i].map(id=>terms.find(t=>t.id===id)!),
            method==="M0"||method==="M1"?[]:q.semantic));
          const cited=[...new Set(findings.flatMap(f=>[...f.supporting_evidence,...f.conflicting_evidence]))];
          predictions.push({id:row.id,method,expected:row.label,predicted:overall(findings.map(f=>f.classification)),
            gold:row.gold,cited,ranked,retrieved:queries[0][method].map(t=>t.id)});
        }
      }
    }
    const summary=Object.fromEntries(methods.map(m=>[m,metrics(predictions.filter(p=>p.method===m))]));
    console.table(summary);
    const report={split,hash,modelVersion,training:train.map(c=>c.family),examples:samples.length,weights,summary,predictions};
    mkdirSync("outputs/scopechangebench",{recursive:true});
    writeFileSync("outputs/scopechangebench/comparison-"+split+".json",JSON.stringify(report,null,2)+"\n");
  }finally{await model.release();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
