import assert from 'node:assert/strict';
import {quantities} from './metrics.mjs';

const phases=['preparationMs','reviewMs','evidenceMs','adjudicationMs','correctionMs'];
const costFields=[...phases,'onboardingMs','directPaise','modelPaise'];
const defaults={coverageLossPP:5,missIncreasePP:5,effortIncreasePct:10,minFamilies:8};
const unitRates=['numericCoverage','wrongfulUnitsAnswered','wrongfulUnitsEligible',
  'missedUnitsAnswered','missedUnitsEligible','exactAnswered','exactEligible'];
const bounded=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;

export function validateCost(cost){
  if(cost==null)return cost;
  assert.deepEqual(Object.keys(cost).sort(),['kind',...costFields].sort(),'Unknown or missing cost field');
  assert(['MEASURED','SIMULATED'].includes(cost.kind),'Specify cost provenance');
  for(const k of costFields)assert(cost[k]===null||bounded(cost[k],1e12),'Invalid cost or duration');
  return cost;
}

function median(values){
  if(!values.length||values.some(x=>x==null))return null;
  const sorted=[...values].sort((a,b)=>a-b);
  const mid=Math.floor(sorted.length/2);
  return sorted.length%2?sorted[mid]:sorted[mid-1]/2+sorted[mid]/2;
}
function total(values){
  if(!values.length||values.some(v=>v==null))return null;
  const n=values.reduce((a,b)=>a+b,0);
  assert(Number.isSafeInteger(n),'Cost total exceeds safe integer precision');
  return n;
}
const workflow=r=>total(phases.map(k=>r.cost?.[k]));

function operations(rows,hourlyINR){
  const known=rows.filter(r=>r.cost!=null);
  const totals=Object.fromEntries(costFields.map(k=>[k,total(rows.map(r=>r.cost?.[k]))]));
  const fees=total([totals.directPaise,totals.modelPaise]);
  const totalWorkflowMs=total(rows.map(workflow));
  const labor=total([totalWorkflowMs,totals.onboardingMs]);
  return {
    kind:known[0]?.cost.kind??null,observed:known.length,...totals,totalWorkflowMs,
    medianWorkflowMs:median(rows.map(workflow)),
    perDecisionPaise:fees===null?null:fees/rows.length,
    // Only the sensitivity calculation assigns a value to labor.
    hypothetical:hourlyINR.map(rate=>({hourlyINR:rate,perDecisionINR:
      fees===null||labor===null?null:(fees/100+labor*rate/3600000)/rows.length}))
  };
}

function estimates(rows,units){
  const hits=rows.filter(r=>r.pred.label===r.ref.label).length;
  const result={
    accuracy:rows.length?100*hits/rows.length:null,
    medianMs:median(rows.map(r=>r.pred.elapsedMs)),medianWorkflowMs:median(rows.map(workflow))
  };
  for(const unit of units){
    const q=quantities(rows.filter(r=>r.packet.unit===unit));
    for(const name of unitRates)result[unit+'.'+name]=q[name].percent;
  }
  return result;
}

function summarize(groups,units){
  const A0=estimates(groups.flatMap(g=>g.A0),units);
  const A1=estimates(groups.flatMap(g=>g.A1),units);
  const difference={};
  for(const key of Object.keys(A0)){
    difference[key]=A0[key]===null||A1[key]===null?null:A1[key]-A0[key];
  }
  return {n:groups.reduce((n,g)=>n+g.A0.length,0),A0,A1,difference};
}

// Mulberry32, one stream per call, with families sorted independently of file order.
function generator(seed){
  return ()=>{
    seed=(seed+0x6D2B79F5)>>>0;
    let t=Math.imul(seed^(seed>>>15),seed|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function percentile(sorted,p){
  if(!sorted.length)return null;
  const offset=(sorted.length-1)*p;
  const lo=Math.floor(offset),hi=Math.ceil(offset);
  return sorted[lo]+(sorted[hi]-sorted[lo])*(offset-lo);
}
function bootstrap(groups,units,keys,seed,replicates,byFamily){
  const rng=generator(seed);
  const samples=Object.fromEntries(keys.map(k=>[k,[]]));
  for(let i=0;groups.length&&i<replicates;i++){
    // Each draw contributes the entire matched group, even on repeated draws.
    const draw=groups.map(()=>groups[Math.floor(rng()*groups.length)]);
    const {difference}=summarize(draw,units);
    for(const key of keys)if(difference[key]!==null)samples[key].push(difference[key]);
  }
  return Object.fromEntries(keys.map(key=>{
    const values=samples[key].sort((a,b)=>a-b);
    // A single cluster has no estimable between-family uncertainty.
    const contributingFamilies=byFamily.filter(f=>f.difference[key]!==null).length;
    const endpoint=p=>contributingFamilies<2?null:percentile(values,p);
    return [key,{contributingFamilies,lower:endpoint(.025),upper:endpoint(.975),undefinedReplicates:replicates-values.length}];
  }));
}

function group(A0,A1){
  const right=new Map(A1.map(r=>[r.id,r]));
  assert(A0.length===A1.length&&right.size===A1.length,'Unmatched or duplicate assignments');
  const families=new Map(),kinds=new Set();
  for(const a of A0){
    const b=right.get(a.id);
    assert(b&&a.status==='valid'&&b.status==='valid','Expected matched valid decisions');
    right.delete(a.id);
    assert.equal(a.family,b.family);
    assert.equal(a.packet.unit,b.packet.unit);
    for(const r of [a,b])if(validateCost(r.cost))kinds.add(r.cost.kind);
    if(!families.has(a.family))families.set(a.family,{family:a.family,A0:[],A1:[]});
    families.get(a.family).A0.push(a);
    families.get(a.family).A1.push(b);
  }
  assert(kinds.size<=1,'Never pool simulated and measured observations');
  return [...families.keys()].sort().map(f=>families.get(f));
}

function screen(groups,units,overall,intervals,ops,thresholds){
  const {A0,A1,difference:d}=overall;
  if(!groups.length||!units.length)return 'INSUFFICIENT_EVIDENCE';
  // Exact equivalence of paired outputs is stronger than equal aggregate accuracy.
  const equivalent=groups.every(g=>g.A0.every(({pred:a},i)=>{
    const b=g.A1[i].pred;
    return a.label===b.label&&a.covered===b.covered&&a.excess===b.excess&&a.work===b.work&&
      JSON.stringify(a.citations)===JSON.stringify(b.citations);
  }));
  const cheaper=ops.A0.hypothetical.every((a,i)=>{
    const b=ops.A1.hypothetical[i];
    return a.perDecisionINR!==null&&b.perDecisionINR!==null&&a.perDecisionINR<b.perDecisionINR;
  });
  if(equivalent&&cheaper)return 'PREFER_SPREADSHEET';
  if(units.some(u=>d[u+'.numericCoverage'] < -thresholds.coverageLossPP||
    d[u+'.missedUnitsAnswered']>thresholds.missIncreasePP)||
    (A0.medianWorkflowMs!==null&&A1.medianWorkflowMs!==null&&
    A1.medianWorkflowMs>A0.medianWorkflowMs*(1+thresholds.effortIncreasePct/100)))return 'REVISE_WORKFLOW';
  const credible=units.every(u=>{
    const ci=intervals[u+'.wrongfulUnitsEligible'];
    return ci.contributingFamilies>=thresholds.minFamilies&&ci.upper!==null&&ci.upper<0&&ci.undefinedReplicates===0&&
      d[u+'.numericCoverage']!==null&&d[u+'.missedUnitsAnswered']!==null;
  });
  return credible&&groups.length>=thresholds.minFamilies&&d.medianWorkflowMs!==null
    ?'CONTINUE_RESEARCH':'INSUFFICIENT_EVIDENCE';
}

export function compare(A0,A1,config={}){
  const {seed=4104,replicates=10000,safetyBlocked=false,hourlyINR=[300,600,1200]}=config;
  const thresholds={...defaults,...config.thresholds};
  assert(bounded(seed,0xffffffff)&&bounded(replicates,100000)&&replicates>0,'Invalid bootstrap settings');
  assert(Array.isArray(hourlyINR)&&hourlyINR.length>0&&hourlyINR.length<=50&&
    hourlyINR.every(v=>Number.isFinite(v)&&v>=0&&v<=1e9),'Invalid labor assumptions');
  assert.deepEqual(Object.keys(thresholds).sort(),Object.keys(defaults).sort());
  assert(Object.values(thresholds).every(v=>Number.isFinite(v)&&v>=0)&&
    Number.isInteger(thresholds.minFamilies)&&thresholds.minFamilies>=2,'Invalid thresholds');
  const groups=group(A0,A1);
  const units=[...new Set(A0.map(r=>r.packet.unit).filter(u=>u!=null))].sort();
  const overall=summarize(groups,units);
  const byFamily=groups.map(g=>({family:g.family,...summarize([g],units)}));
  const intervals=bootstrap(groups,units,Object.keys(overall.difference),seed,replicates,byFamily);
  const ops={A0:operations(A0,hourlyINR),A1:operations(A1,hourlyINR)};
  return {
    version:'paired-family-v1-mulberry32',seed,replicates,thresholds,families:groups.length,
    overall,intervals,operations:ops,
    byFamily,
    leaveOneOut:groups.map(g=>({omitted:g.family,...summarize(groups.filter(f=>f!==g),units)})),
    screen:safetyBlocked?'SAFETY_BLOCKED':screen(groups,units,overall,intervals,ops,thresholds),
    decision:safetyBlocked?'SAFETY_BLOCKED':'INSUFFICIENT_EVIDENCE',
    warning:'Public rehearsal only. Too few independent families for reliable inference. The hypothetical screen cannot establish agreement, demand, recoverability or approval.'
  };
}
