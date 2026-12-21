import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {packet,validate} from '../annotation/schema.mjs';
import {hash,warning} from '../annotation/store.mjs';
import {dataset,datasetVersion,armRegistry,assertSchedule,exact} from './dataset.mjs';
import {metrics} from './metrics.mjs';
import {evidence} from './evidence.mjs';
import {compare,validateCost} from './statistics.mjs';

function ingest(schedule,arm,registry,mode){
  exact(arm,['code','version','outputs']);
  assert(typeof arm.code==='string'&&Object.hasOwn(registry,arm.code),'Unregistered workflow');
  const {slot,version}=registry[arm.code];
  assert(arm.version===version&&Array.isArray(arm.outputs),'Invalid workflow version or outputs');
  const outputs=new Map();
  for(const entry of arm.outputs){
    exact(entry,['assignment','response',...['cost','probability'].filter(k=>Object.hasOwn(entry,k))]);
    const id=entry.assignment?.id;
    assert(typeof id==='string'&&!outputs.has(id),'Duplicate or absent assignment');
    outputs.set(id,entry);
  }
  const result=schedule.map(c=>{
    const p=packet(c.id,slot);
    const item=outputs.get(p.id);
    outputs.delete(p.id);
    const row={...c,packet:p,raw:item?.response??null,pred:null,cost:null,probability:null,status:'missing'};
    if(!item)return row;
    assert(isDeepStrictEqual(p,item.assignment),'Mismatched evidence or action');
    validateCost(item.cost);
    if(item.cost&&mode==='SIMULATED')assert.equal(item.cost.kind,'SIMULATED');
    if(item.probability!=null)assert(Number.isFinite(item.probability)&&item.probability>=0&&item.probability<=1);
    if(registry[arm.code].allowAbstention===true&&row.raw?.abstain===true&&Object.keys(row.raw).length===1){
      exact(row.raw,['abstain']);
      row.status='abstained';
      return row;
    }
    try{
      row.pred=validate(p,row.raw);
      row.status='valid';
      row.cost=item.cost??null;
      row.probability=item.probability??null;
    }catch{row.status='invalid'}
    return row;
  });
  assert(!outputs.size,'Foreign assignment');
  return result;
}

function visible({slot,id,version,...view}){return view}
export function evaluate(input,config={},referenceRoot,registry=armRegistry){
  exact(input,['mode','version','arms']);
  assert.equal(input.version,datasetVersion);
  assert(Array.isArray(input.arms)&&input.arms.length===2,'Select two workflows');
  const schedule=dataset(input.mode,referenceRoot);
  assertSchedule(schedule);
  const [base,candidate]=input.arms.map(a=>a.code);
  assert(base==='A0'&&/^A[1-9][0-9]*$/.test(candidate),'Expected A0 then distinct challenger');
  const [left,right]=input.arms.map(arm=>ingest(schedule,arm,registry,input.mode));
  assert(new Set(input.arms.flatMap(arm=>arm.outputs.map(o=>o.cost?.kind).filter(Boolean))).size<=1,
    'Mixed cost provenance');
  const decisions=[],a=[],b=[];
  for(const [i,x] of left.entries()){
    const y=right[i];
    assert(x.id===y.id&&x.family===y.family&&isDeepStrictEqual(visible(x.packet),visible(y.packet)));
    if(x.pred&&y.pred){a.push(x);b.push(y)}
    for(const [code,r] of [[base,x],[candidate,y]]){
      const numeric=r.pred?.excess!=null&&r.ref.excess!==null;
      const difference=numeric?r.pred.excess-r.ref.excess:null;
      decisions.push({family:r.family,id:r.id,pair:r.pair,arm:code,status:r.status,
        correct:r.pred?r.pred.label===r.ref.label:null,unit:r.packet.unit,
        wrongful:numeric?Math.max(0,difference):null,missed:numeric?Math.max(0,-difference):null,
        deferred:r.ref.excess===null?null:r.pred?r.pred.excess===null:r.status==="abstained"?true:null});
    }
  }
  const summarize=rows=>({...metrics(rows),...evidence(rows)});
  const arms={[base]:summarize(left),[candidate]:summarize(right)};
  const safetyBlocked=Object.values(arms).some(arm=>arm.evidence.safetyBlocked);
  assert(Object.keys(config).every(k=>['seed','replicates','hourlyINR','thresholds'].includes(k)));
  const comparison=compare(a,b,{...config,safetyBlocked});
  comparison.armOrder={A0:base,A1:candidate};
  comparison.gates={independentReview:false,demandAndRecoverability:false,migrationAuthorization:false};
  if(a.length!==schedule.length&&!safetyBlocked)comparison.screen='INSUFFICIENT_EVIDENCE';
  const scripted=input.mode==='SIMULATED'||schedule.some(c=>c.ref.rationale.startsWith('SIMULATED'))||
    [...left,...right].some(r=>r.pred?.rationale.startsWith('SIMULATED'));
  const report={warning:scripted?warning:'PUBLIC REHEARSAL — NOT INDEPENDENT HUMAN EVIDENCE',
    mode:input.mode,dataset:{families:new Set(schedule.map(c=>c.family)).size,independent:0,
      decisions:schedule.length,provenance:'Public museum and localization training pairs',version:datasetVersion},
    arms,matched:a.length,comparison,decision:safetyBlocked?'SAFETY_BLOCKED':'INSUFFICIENT_EVIDENCE'};
  return {report,decisions,referenceHash:hash(JSON.stringify(schedule.map(c=>c.ref)))};
}
