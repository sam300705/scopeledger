import {lstatSync,readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {schedule} from "./cases.ts";
import {validate} from "./response.mjs";

const roles=["A","B"];
function load(root,role,entries,invalid){
  const dir=join(root,role);
  const accepted=new Map(), seen=new Set();
  const assignments=new Map(entries.map(c=>[c.packet.id,c]));
  if(!readdirSync(root).includes(role))return accepted;
  if(!lstatSync(dir).isDirectory())throw Error("Invalid response directory");
  for(const [index,file] of readdirSync(dir).sort().entries()){
    const reject=problem=>invalid.push({role,fileNumber:index+1,problem});
    const path=join(dir,file);
    const stat=lstatSync(path);
    if(!stat.isFile()||stat.size>8192||!file.endsWith(".json")){
      reject("Unexpected file or size");
      continue;
    }
    let r;
    const data=readFileSync(path,"utf8");
    try{r=JSON.parse(data)}catch{reject("Malformed JSON");continue}
    const item=assignments.get(r?.id);
    if(!item||r.reviewer!==role){reject("Foreign assignment or reviewer");continue}
    if(r.version!==item.packet.version){reject("Stale version");continue}
    try{validate(item.packet,r)}catch{reject("Invalid response fields");continue}
    if(seen.has(r.id)){
      accepted.delete(item.name);
      reject("Duplicate assignment excluded");
      continue;
    }
    seen.add(r.id);
    if(file!==r.id+".json"){reject("Unexpected filename");continue}
    accepted.set(item.name,r);
  }
  return accepted;
}

const rate=(count,total)=>({count,total,percent:total?100*count/total:null});
const count=(list,test)=>list.filter(test).length;
const split=r=>r?.decision==="split";
const equalSplit=(a,b)=>a.covered===b.covered&&a.excess===b.excess;

export function agreement(pairs,field,labels){
  const matrix=labels.map(a=>labels.map(b=>count(pairs,p=>p.A[field]===a&&p.B[field]===b)));
  const n=pairs.length;
  const matches=count(pairs,p=>p.A[field]===p.B[field]);
  const expected=labels.reduce((sum,l)=>sum+count(pairs,p=>p.A[field]===l)*count(pairs,p=>p.B[field]===l),0);
  return {labels,matrix,agreement:rate(matches,n),kappa:n*n===expected?null:(matches*n-expected)/(n*n-expected)};
}

function compareReference(r,key){
  if(!r)return {status:"missing"};
  if(key.excess===null)return {status:split(r)?"unsupported":"abstained"};
  if(!split(r))return {status:"deferred",deferred:key.excess};
  const delta=r.excess-key.excess;
  return {status:delta>0?"over":delta<0?"under":"exact",wrongful:Math.max(0,delta),missed:Math.max(0,-delta)};
}

export function summarize(rows,role){
  const valid=rows.filter(p=>p[role]);
  const answers=valid.map(p=>p[role]);
  const times=answers.map(r=>r.elapsedMs).sort((a,b)=>a-b);
  const n=times.length;
  const status=s=>count(valid,p=>p.comparison[role].status===s);
  const total=(list,fn)=>list.reduce((sum,p)=>sum+fn(p),0);
  const numeric=valid.filter(p=>p.key.excess!==null);
  const answered=numeric.filter(p=>split(p[role]));
  const covered=answered.filter(p=>p.key.excess===0);
  const wrongful=total(answered,p=>p.comparison[role].wrongful);
  const missed=total(answered,p=>p.comparison[role].missed);
  const unknown=valid.length-numeric.length;
  const histogram=field=>Object.fromEntries([...new Set(answers.map(r=>r[field]))].map(v=>[v,count(answers,r=>r[field]===v)]));
  return {
    submitted:rate(n,rows.length),missing:rows.length-n,
    decisionCoverage:rate(count(answers,split),n),abstention:rate(count(answers,r=>!split(r)),n),
    completeness:histogram("completeness"),confidence:histogram("confidence"),reasons:histogram("reason"),
    medianMs:n?times[Math.floor((n-1)/2)]/2+times[Math.floor(n/2)]/2:null,
    fictionalReference:{
      unsupported:rate(status("unsupported"),unknown),correctAbstention:rate(status("abstained"),unknown),
      highConfidenceUnsupported:count(valid,p=>p.comparison[role].status==="unsupported"&&p[role].confidence==="high"),
      numericCoverage:rate(answered.length,numeric.length),
      exactAnswered:rate(status("exact"),answered.length),exactEligible:rate(status("exact"),numeric.length),
      overCases:rate(status("over"),answered.length),underCases:rate(status("under"),answered.length),
      fullyCoveredMarkedExtra:rate(count(covered,p=>p[role].excess>0),covered.length),
      wrongfulUnitsAnswered:rate(wrongful,total(answered,p=>p.key.covered)),
      wrongfulUnitsEligible:rate(wrongful,total(numeric,p=>p.key.covered)),
      missedUnitsAnswered:rate(missed,total(answered,p=>p.key.excess)),
      deferredCases:status("deferred"),deferredUnits:total(numeric,p=>p.comparison[role].deferred??0)
    }
  };
}

export function score(root){
  if(!lstatSync(root).isDirectory())throw Error("Expected response directory");
  const invalid=[];
  for(const name of readdirSync(root))if(!roles.includes(name))invalid.push({problem:"Unexpected entry outside A/B"});
  const a=schedule("A"),b=schedule("B");
  const A=load(root,"A",a,invalid),B=load(root,"B",b,invalid);
  const names=new Set(a.map(c=>c.name));
  if(names.size!==a.length||new Set(b.map(c=>c.name)).size!==a.length||
     b.length!==a.length||b.some(c=>!names.has(c.name)))throw Error("Scenario mapping mismatch");
  const rows=a.map(({name,key,packet})=>{
    const {project:family,effective,known,demand}=packet;
    const left=A.get(name)??null,right=B.get(name)??null;
    const comparison={A:compareReference(left,key),B:compareReference(right,key)};
    const flags=[];
    if(!left||!right)flags.push(!left&&!right?"both missing":!left?"A missing":"B missing");
    else{
      for(const field of ["completeness","work","decision","reason"])if(left[field]!==right[field])flags.push(field);
      if(split(left)&&split(right)&&!equalSplit(left,right))flags.push("split");
      if(left.references.length!==right.references.length||left.references.some(x=>!right.references.includes(x)))flags.push("anchors");
    }
    if(Object.values(comparison).some(c=>["over","under","unsupported","deferred"].includes(c.status)))
      flags.push(family==="Brochure"?"review March acceptance and completeness assumptions":"fictional reference differs");
    return {family,name,effective,known,demand,A:left,B:right,flags,key,comparison};
  });
  const pairs=rows.filter(p=>p.A&&p.B);
  const joint=pairs.filter(p=>split(p.A)&&split(p.B));
  return {invalid,rows,summary:{
    families:new Set(rows.map(p=>p.family)).size,paired:rate(pairs.length,rows.length),
    onlyA:count(rows,p=>p.A&&!p.B),onlyB:count(rows,p=>p.B&&!p.A),neither:count(rows,p=>!p.A&&!p.B),
    completeness:agreement(pairs,"completeness",["complete","incomplete","uncertain"]),
    decision:agreement(pairs,"decision",["split","unknown"]),
    onlyAAbstains:count(pairs,p=>!split(p.A)&&split(p.B)),onlyBAbstains:count(pairs,p=>split(p.A)&&!split(p.B)),
    exactAnchorSet:rate(count(pairs,p=>!p.flags.includes("anchors")),pairs.length),
    exactSplit:rate(count(joint,p=>equalSplit(p.A,p.B)),joint.length),
    A:summarize(rows,"A"),B:summarize(rows,"B")
  }};
}
