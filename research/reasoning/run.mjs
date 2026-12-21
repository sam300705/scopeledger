import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {cases,packet,validate} from '../annotation/schema.mjs';
import {dataset,armRegistry,simulatedInput} from '../evaluation/dataset.mjs';
import {evaluate} from '../evaluation/evaluate.mjs';
import {metrics} from '../evaluation/metrics.mjs';
import {evidence} from '../evaluation/evidence.mjs';
import {digest,freeze,load,infer,neutral,quality,response} from '../pipeline/local.mjs';
import {reason,searchQuery,version} from './decision.mjs';
import {controls} from './controls.mjs';

const rate=(n,d)=>d?n/d:null;
const codes=['A3','A9','A10','A11'];
const config={A3:freeze.version,A9:'expanded-v1',A10:version,A11:version+'-expanded'};
function verify(){
  const sources={};
  for(const file of ['FROZEN','RULES']){
    for(const line of readFileSync('research/reasoning/'+file,'utf8').trim().split('\n')){
      const [expected,path]=line.split('  ');
      sources[path]=digest(readFileSync(path));
      assert.equal(sources[path],expected,path);
    }
  }
  sources.runner=digest(readFileSync(new URL('./run.mjs',import.meta.url)));
  return sources;
}
function submit(p,r){
  if(r.reason)return {abstain:true};
  // No participant confidence or time exists. Ignore these legacy fields in summaries.
  return {...response(p,{...r,ms:{}}),work:p.unit===null?'defect':'new',
    covered:r.covered??null,excess:r.excess??null,completeness:r.account?'complete':'uncertain',
    exception:'Manual review required',question:r.question??'',next:r.next};
}
function summarized(rows){
  const {classification,units}=metrics(rows);
  const raw=rows.filter(r=>r.out.raw);
  const extracted=rows.filter(r=>r.pred&&r.ref.covered!==null&&r.pred.covered!==null);
  const extraction={comparable:extracted.length,
    splitErrors:extracted.filter(r=>r.pred.covered!==r.ref.covered||r.pred.excess!==r.ref.excess).length,
    unsupported:rows.filter(r=>r.out.reason).map(r=>({id:r.id,reason:r.out.reason})),
    disputedPolarity:rows.flatMap(r=>(r.pred?.citations??[]).filter(c=>r.ref.citations.some(x=>x.id===c.id&&x.side!==c.side)).map(c=>c.id)),
    deficitChecks:rows.filter(r=>r.deficit!==null).map(r=>({id:r.id,expected:r.deficit,observed:r.out.account?.deficit??null}))};
  const sum=key=>rows.reduce((n,r)=>n+(r[key]??0),0);
  const retrieval={};
  for(const method of ['bm25','minilm','rrf']){
    retrieval[method]=[1,3].map(k=>{
      const parts=rows.map(r=>quality(r.hits[method],r.ref.citations.map(c=>c.id),k));
      const total=key=>parts.reduce((a,p)=>a+p[key],0);
      const hits=total('correct'),returned=total('returned'),expected=total('expected');
      return {k,hits,returned,expected,omitted:expected-hits,precision:rate(hits,returned),recall:rate(hits,expected)};
    });
  }
  return {extraction,scheduled:rows.length,accepted:sum('accepted'),abstentions:classification.modelAbstention.count,
    rawCorrect:raw.filter(r=>r.ref.label===r.out.raw).length,rawLabels:raw.length,
    rawAccuracy:rate(raw.filter(r=>r.ref.label===r.out.raw).length,raw.length),
    classification,units,...evidence(rows),retrieval,confidenceCoverage:null,cost:null,
    wrongWarrantyTransfers:rows.filter(r=>r.packet.unit===null&&r.pred?.label==='IN_SCOPE'&&r.ref.label!=='IN_SCOPE').length};
}
function contrast(arms){
  const keys=['rawCorrect','accepted','abstentions','scheduledCorrect'];
  const diffs={};
  for(const code of codes.slice(1)){
    const family=Object.keys(arms.A3.families).sort();
    const values=(arm,f)=>{
      const s=arms[arm].families[f];
      return [s.rawCorrect,s.accepted,s.abstentions,s.classification.accuracy.count].map(n=>n/s.scheduled);
    };
    const differences=family.map(f=>values(code,f).map((x,i)=>x-values('A3',f)[i]));
    // Equal family sizes. Each draw retains all scheduled rows including refusals.
    let seed=4104;
    function pick(){
      seed=(seed+0x6D2B79F5)>>>0;
      let t=Math.imul(seed^(seed>>>15),seed|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return differences[Math.floor(((t^(t>>>14))>>>0)/4294967296*family.length)];
    }
    const samples=Array.from({length:10000},()=>family.map(pick));
    diffs[code]={versus:'A3',keys,byFamily:Object.fromEntries(family.map((f,i)=>[f,differences[i]])),
      seed:4104,draws:samples.length,interval:null,descriptiveRange:keys.map((_,i)=>{
        const v=samples.map(draw=>draw.reduce((s,d)=>s+d[i],0)/draw.length);
        return [Math.min(...v),Math.max(...v)];
      })};
  }
  return diffs;
}

export async function run(){
  const sources=verify();
  const start=performance.now(),model=await load();
  const timing={startupMs:performance.now()-start,actions:[]};
  const predictions=[];
  try{
    for(const {id} of cases){
      const p=neutral(packet(id,'B'));
      const first=await infer(p,model),second=await infer(p,model,searchQuery(p));
      const begin=performance.now(),one=reason(p,first.rankings.rrf),mid=performance.now();
      const two=reason(p,second.rankings.rrf);
      timing.actions.push({id,first:first.ms,second:second.ms,reasonFirst:mid-begin,reasonSecond:performance.now()-mid});
      const {ms:m1,...A3}=first,{ms:m2,...A9}=second;
      predictions.push({id,input:digest(JSON.stringify(p)),A3,A9,A10:one,A11:two});
    }
  }finally{await model.release()}
  const frozen=JSON.parse(readFileSync('docs/research-v2/GOAL-7-SIMULATED.json','utf8'));
  assert.deepEqual(freeze,frozen.manifest.freeze);
  const refs=dataset('SIMULATED');
  for(const item of predictions){
    const previous=frozen.rows.find(r=>r.id===item.id);
    assert.equal(item.input,previous.input);
    assert.equal(item.A3.raw,previous.raw);assert.equal(item.A3.reason,previous.reason);
    assert.deepEqual(item.A3.rankings,previous.rankings);
    assert.deepEqual(item.A3.citations,previous.citations);
  }
  const arms={};
  for(const code of codes){
    const rows=predictions.map(item=>{
      const p=packet(item.id,'B'),out=item[code];
      assert.equal(digest(JSON.stringify(neutral(p))),item.input);
      const raw=['A3','A9'].includes(code)?response(p,{...out,ms:{}}):submit(p,out);
      let status='abstained',pred=null;
      if(!raw.abstain){
        try{pred=validate(p,raw);status='valid'}catch{status='invalid'}
      }
      const hits=item[code==='A9'||code==='A11'?'A9':'A3'].rankings;
      const ref=refs.find(r=>r.id===item.id);
      item[code].audit={status,rawCorrect:out.raw===null?null:out.raw===ref.ref.label,
        omittedAt3:ref.ref.citations.filter(c=>!hits.rrf.slice(0,3).some(h=>h.id===c.id)).map(c=>c.id)};
      return {...ref,packet:p,out,hits,raw,pred,status,accepted:Number(!!pred)};
    });
    const input=simulatedInput(),v=config[code];
    input.arms[1]={code,version:v,outputs:rows.map(r=>({assignment:r.packet,response:r.raw}))};
    const result=evaluate(input,{},undefined,{...armRegistry,[code]:{version:v,slot:'B',allowAbstention:true}});
    assert.equal(result.referenceHash,frozen.referenceHash);
    const total=summarized(rows);
    for(const row of rows){
      const diagnostic=evidence([{...row,status:'invalid',raw:{citations:row.out.citations}}]);
      assert(!diagnostic.evidence.safetyBlocked&&diagnostic.evidence.invalidCitations===0);
    }
    assert.deepEqual(total.classification,result.report.arms[code].classification);
    assert.deepEqual(total.units,result.report.arms[code].units);
    assert(!total.evidence.safetyBlocked,'Unsafe citations');
    const families=Object.fromEntries([...new Set(rows.map(r=>r.family))].map(f=>[f,summarized(rows.filter(r=>r.family===f))]));
    arms[code]={total,families};
  }
  timing.conventions='Milliseconds, startup includes asset verification. Each search includes its own indexing. A10 and A11 use first and second retrieval respectively, replacing classifier decision time. Excludes scoring and file IO.';
  timing.families={};
  for(const family of new Set(refs.map(r=>r.family))){
    const times=timing.actions.filter(t=>refs.some(r=>r.id===t.id&&r.family===family));
    timing.families[family]=Object.fromEntries(codes.map(code=>{
      const stages=times.map(t=>{
        const pass=['A3','A10'].includes(code)?t.first:t.second;
        const {bm,ml,rr}=pass;
        const decision=code==='A10'?t.reasonFirst:code==='A11'?t.reasonSecond:pass.decision;
        return {bm,ml,rr,decision,total:bm+ml+rr+decision};
      });
      return [code,Object.fromEntries(Object.keys(stages[0]).map(k=>[k,stages.reduce((n,s)=>n+s[k],0)]))];
    }));
  }
  const warning='SIMULATED references and public controls. Local computations only. No independent inference.';
  const manifest={warning,sources,freeze,config,referenceHash:frozen.referenceHash,node:process.version,
    packetHashes:predictions.map(r=>r.input),seed:4104,replicates:10000};
  return {report:{warning,arms,differences:contrast(arms),controls:controls(),predictions},manifest,timing:{warning,...timing}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=await run();
  mkdirSync('outputs',{recursive:true});
  const dir=mkdtempSync('outputs/SIMULATED-reasoning-');
  for(const [name,value] of Object.entries(result))
    writeFileSync(dir+'/'+name+'.json',JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  console.log(dir);
}
