import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {miniLM,modelVersion} from '../../features/retrieval/model.ts';
import {algorithm,bm25,fuse,settings} from '../../features/retrieval/rank.ts';
import {classify} from '../../features/analysis/domain.ts';
import {category} from '../../bench/fixture.ts';

export const digest = data=>createHash('sha256').update(data).digest('hex');
const assets={
  'onnx/model_quantized.onnx':'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1',
  'tokenizer.json':'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0',
  'tokenizer_config.json':'9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3'
};
export const freeze={version:'public-local-v1',algorithm,modelVersion,assets,
  k:[1,3],semanticDepth:10,candidates:6,settings:{k1:1.2,b:0.75,floor:0.24,k:60,depth:20},
  query:'action',ties:'ascending scoped ID',backend:'wasm single thread'};
export async function load(){
  assert.deepEqual(settings,freeze.settings);
  function read(name){
    const data=readFileSync('node_modules/@ryanstark24/sfgraph-models/data/Xenova/all-MiniLM-L6-v2/'+name);
    assert.equal(digest(data),assets[name]);
    return data;
  }
  return miniLM(read('onnx/model_quantized.onnx'),JSON.parse(read('tokenizer.json')),JSON.parse(read('tokenizer_config.json')));
}

export function neutral({slot,id,version,...visible}){
  return structuredClone(visible);
}
export function eligible(p){
  const ids=new Set();
  const iso=s=>typeof s==='string'&&new Date(s).toISOString()===s;
  assert(iso(p.T)&&iso(p.K));
  for(const e of p.evidence){
    assert(!ids.has(e.id)&&iso(e.recorded)&&iso(e.effective)&&e.effective<=p.T&&e.recorded<=p.K);
    ids.add(e.id);
  }
  return p.language==='en'&&[null,'pickup','page'].includes(p.unit)&&p.evidence.length>0;
}
const timed=async fn=>{
  const start=performance.now();
  const value=await fn();
  return [value,performance.now()-start];
};
export async function infer(p,model,query=p.action){
  if(!eligible(p))return {reason:'unsupported or empty',manual:true};
  const terms=p.evidence.map(({id,text})=>({id,text,category:category(text),anchor:id,source:'visible',suggestion:'Other'}));
  const [lexical,bm]=await timed(()=>bm25(terms,query));
  const [semantic,ml]=await timed(async()=>model.search(await model.index(terms),query));
  const top=semantic.slice(0,freeze.semanticDepth);
  const [fusion,rr]=await timed(()=>fuse(lexical,top));
  const candidates=fusion.slice(0,freeze.candidates).map(h=>terms.find(t=>t.id===h.id));
  const [f,decision]=await timed(()=>classify(p.action,candidates,top));
  const citations=[];
  for(const [side,list] of [['support',f.supporting_evidence],['oppose',f.conflicting_evidence]]){
    for(const id of new Set(list)){
      const source=candidates.find(t=>t.id===id);
      assert(source,'foreign citation');
      citations.push({id,side,start:0,end:[...source.text].length,quote:source.text});
    }
  }
  const raw=f.classification.toUpperCase();
  const reason=!citations.length?'no grounded citation':p.demand!==null?'unsupported balance arithmetic':null;
  return {rankings:{bm25:lexical,minilm:semantic,rrf:fusion},raw,citations,reason,manual:true,
    rationale:f.concise_evidence_based_rationale,ms:{bm,ml,rr,decision}};
}

export function response(p,r){
  if(r.reason)return {abstain:true};
  return {schema:p.schema,id:p.id,slot:p.slot,version:p.version,unit:p.unit,revision:1,
    label:r.raw,covered:null,excess:null,confidence:'low',completeness:'uncertain',work:'unclear',
    exception:'Manual warranty review required',rationale:r.rationale,question:'Can coverage be verified?',
    next:'Manual review',elapsedMs:Math.round(Object.values(r.ms).reduce((a,b)=>a+b,0)),
    submittedAt:new Date().toISOString(),citations:r.citations};
}

export function quality(hits,ids,k){
  const retrieved=hits.slice(0,k);
  const correct=retrieved.filter(h=>ids.includes(h.id)).length;
  return {correct,returned:retrieved.length,expected:ids.length,
    precision:retrieved.length?correct/retrieved.length:null,recall:ids.length?correct/ids.length:null};
}
