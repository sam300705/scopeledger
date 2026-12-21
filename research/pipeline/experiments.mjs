import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packet,cases} from '../annotation/schema.mjs';
import {dataset} from '../evaluation/dataset.mjs';
import {neutral,infer,load,digest,freeze} from './local.mjs';
import {run} from './run.mjs';

export function guard(p,r){
  if(r.reason||r.raw!=='IN_SCOPE')return r;
  const deny=()=>({...r,reason:'manual verification required'});
  const track=/^Correct clipping on track (\d+)\.$/i.exec(p.action)?.[1];
  if(!track||p.unit!==null||p.request!==p.action)return deny();
  const visible=p.evidence.filter(e=>r.rankings.rrf.slice(0,freeze.candidates).some(h=>h.id===e.id));
  const verification=visible.find(e=>e.text===`Engineer verified clipping on track ${track}.`);
  const coverage=visible.find(e=>/^Correction of a verified recording fault is covered separately and consumes no pickup\.$/.test(e.text));
  if(!verification||!coverage||p.evidence.some(e=>/\b(not verified|unverified|disputed|revoked|excluded|void)\b/i.test(e.text)))return deny();
  return {...r,citations:[verification,coverage].map(({id,text})=>({id,side:'support',quote:text,start:0,end:[...text].length}))};
}

function summary(rows,refs){
  const answered=rows.filter(r=>!r.reason);
  const quality={};
  for(const arm of ['bm25','minilm','rrf']){
    const totals=rows.map(r=>r.quality[arm][1]);
    const sum=k=>totals.reduce((s,x)=>s+x[k],0);
    quality[arm]={precision:sum('returned')?sum('correct')/sum('returned'):null,
      recall:sum('correct')/sum('expected'),missing:sum('expected')-sum('correct')};
  }
  const units={};
  for(const r of rows){
    const {unit,excess,covered}=refs.get(r.id);
    if(unit===null)continue;
    assert(r.reason,'Unexpected numeric answer');
    const u=units[unit]??={wrongful:null,missed:null,deferred:0,covered:0,excess:0,unknown:0};
    if(excess===null)u.unknown++;
    else{u.deferred++;u.covered+=covered;u.excess+=excess}
  }
  return {quality,units,rawCorrect:rows.filter(r=>r.rawCorrect).length,
    answered:answered.length,errors:answered.filter(r=>!r.rawCorrect).length,
    totalMs:rows.reduce((n,r)=>n+Object.values(r.ms).reduce((a,b)=>a+b,0),0),
    calibratedConfidence:null,cost:null,interval:null};
}

async function controls(){
  const model=await load();
  const T='2026-07-01T00:00:00.000Z';
  const output=[];
  try{
    for(const [action,extra] of [['Correct clipping on track 83.','Office is blue.'],
      ['Correct clipping on track 83.','Office is red.'],['Do not correct clipping on track 83.','Office is blue.']]){
      const evidence=['Engineer verified clipping on track 83.',
        'Correction of a verified recording fault is covered separately and consumes no pickup.',extra]
        .map((text,i)=>({id:'studio-'+i,text,effective:T,recorded:T}));
      const p={T,K:T,language:'en',action,request:action,evidence,unit:null,demand:null};
      const r=await infer(p,model);
      output.push({action,extra,raw:r.raw,guarded:guard(p,r).reason?'defer':r.raw});
    }
  }finally{await model.release()}
  assert.equal(output[0].raw,output[1].raw);
  assert.equal(output[0].guarded,output[1].guarded);
  assert.notEqual(output[2].guarded,'IN_SCOPE');
  return output;
}

export async function experiment(){
  const bytes=readFileSync('docs/research-v2/GOAL-7-SIMULATED.json');
  const baseline=JSON.parse(bytes);
  const expanded=await run(p=>p.action+' '+p.rule);
  assert.deepEqual(expanded.manifest.hashes,baseline.manifest.hashes);
  assert.deepEqual(expanded.manifest.freeze,baseline.manifest.freeze);
  assert.equal(expanded.referenceHash,baseline.referenceHash);
  const refs=new Map(dataset('SIMULATED').map(c=>[c.id,c.ref]));
  const guarded=baseline.rows.map(r=>{
    const p=neutral(packet(r.id,'B'));
    assert.equal(r.input,digest(JSON.stringify(p)));
    const start=performance.now();
    const g=guard(p,r);
    return {...g,ms:{...r.ms,guard:performance.now()-start}};
  });
  const families={};
  for(const family of new Set(cases.map(c=>c.family))){
    families[family]=Object.fromEntries(Object.entries({baseline:baseline.rows,expanded:expanded.rows,guarded})
      .map(([key,data])=>[key,summary(data.filter(r=>r.family===family),refs)]));
  }
  const diagnostics=cases.map(({id,pair,tags},i)=>{
    const a=baseline.rows[i],b=expanded.rows[i];
    assert(a.id===id&&b.id===id&&a.input===b.input);
    const g=guarded[i];
    const p=packet(id,'B');
    for(const r of [a,b,g])for(const c of r.citations)
      assert(p.evidence.some(e=>e.id===c.id&&e.text===c.quote&&e.effective<=p.T&&e.recorded<=p.K));
    return {id,pair,tags,reference:refs.get(id).label,baseline:a.raw,expanded:b.raw,
      guard:g.reason?'defer':g.raw,unsupported:!a.reason&&!a.rawCorrect,
      omittedAtThree:refs.get(id).citations.filter(c=>!a.rankings.rrf.slice(0,3).some(h=>h.id===c.id)).map(c=>c.id)};
  });
  return {warning:baseline.warning,frozen:digest(bytes),protocol:digest(readFileSync('research/pipeline/PROTOCOL.md')),
    families,diagnostics,controls:await controls(),expanded};
}
if(process.argv[1]?.endsWith('/pipeline/experiments.mjs'))console.log(JSON.stringify(await experiment(),null,2));
