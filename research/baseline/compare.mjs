import {execFileSync} from "node:child_process";
import {realpathSync,mkdirSync,mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {join,resolve,basename} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {schedule} from "../reviewer/cases.ts";
import {collect} from "../reviewer/tool.mjs";
import {agreement,score,summarize} from "../reviewer/score.mjs";

const roles=["A","B"];
const script=fileURLToPath(new URL("./sheets.py",import.meta.url));
const call=(op,path,data)=>execFileSync("python3",[script,op,path],{input:JSON.stringify(data),encoding:"utf8"});
export function generate(root){
  const packets=roles.flatMap(role=>schedule(role).map(({packet})=>packet));
  call("generate",root,packets);
  writeFileSync(join(root,"release.txt"),packets.map(p=>p.reviewer+"/"+p.id+".xlsx").join("\n")+"\n");
}
export function accept(root,role,file){
  if(!roles.includes(role))throw Error("Invalid assignment");
  const item=schedule(role).find(e=>e.packet.id+".xlsx"===basename(file));
  if(!item)throw Error("Use the original filename and assigned reviewer");
  const r=JSON.parse(call("read",file,item.packet));
  mkdirSync(root,{recursive:true});
  const temp=mkdtempSync(join(root,"incoming-"));
  try{
    const input=join(temp,"response.json");
    writeFileSync(input,JSON.stringify(r),{mode:0o600});
    collect(root,role,input);
  }finally{rmSync(temp,{recursive:true,force:true});}
}

const rate=v=>v.percent===null?"unavailable":v.count+"/"+v.total+" ("+v.percent.toFixed(1)+"%)";
const metrics=r=>{
  const f=r.fictionalReference;
  return {"Exact / eligible":rate(f.exactEligible),"Exact / answered":rate(f.exactAnswered),
    "Numeric coverage":rate(f.numericCoverage),"Wrongful / covered answered":rate(f.wrongfulUnitsAnswered),
    "Wrongful / covered eligible":rate(f.wrongfulUnitsEligible),"Missed / excess answered":rate(f.missedUnitsAnswered),
    "Deferred cases / units":f.deferredCases+" cases, "+f.deferredUnits+" units",
    "Unsupported splits":rate(f.unsupported),"Abstained":rate(r.abstention),
    "Uncertain completeness":r.completeness.uncertain??0,"Median ms":r.medianMs??"unavailable"};
};
export function compare(sheet,html,simulated=false){
  if(realpathSync(sheet)===realpathSync(html))throw Error("Use separate response roots");
  const sources=[score(sheet),score(html)];
  if(sources.some(s=>s.invalid.length))throw Error("Invalid submissions. Resolve in Goal 2 before comparing.");
  const rows=sources[0].rows.map((p,i)=>{
    const other=sources[1].rows[i];
    if(p.name!==other.name)throw Error("Scenario mismatch");
    const pair={family:p.family,effective:p.effective,known:p.known};
    for(const role of roles){
      const a=p[role], b=other[role];
      pair[role]={matched:!!(a&&b),sheet:a,html:b};
    }
    return pair;
  });
  const matched=sources.map(({rows:original})=>original.map((r,i)=>({...r,
    A:rows[i].A.matched?r.A:null,B:rows[i].B.matched?r.B:null})));
  const label=simulated?"SIMULATED":"UNVERIFIED";
  const md=["# "+label+" • Spreadsheet versus HTML","",
    "Insufficient evidence for a product decision. Fictional cases only. Brochure is one linked family. No timing or human agreement claim.",""];
  const paired=matched.map(group=>group.filter(r=>r.A&&r.B));
  const families=[...new Set(rows.map(r=>r.family))].map(family=>{
    const views=rows.filter(row=>row.family===family);
    return {family,views:views.length,matchedA:views.filter(v=>v.A.matched).length,matchedB:views.filter(v=>v.B.matched).length};
  });
  const summary={families,agreement:paired.map(pairs=>({
    n:pairs.length,
    completeness:agreement(pairs,"completeness",["complete","incomplete","uncertain"]),
    decision:agreement(pairs,"decision",["split","unknown"])
  }))};
  md.push("Both slots available in both arms: "+paired[0].length+" cases. Agreement uses this intersection only.","");
  for(const [i,arm] of summary.agreement.entries()){
    md.push((i===0?"Spreadsheet":"HTML")+" decision agreement "+rate(arm.decision.agreement)+
      ", kappa "+(arm.decision.kappa?.toFixed(3)??"unavailable")+".","");
  }
  for(const role of roles){
    const [a,b]=matched.map(group=>summarize(group,role));
    const both=rows.filter(p=>p[role].matched&&p[role].sheet.decision==="split"&&p[role].html.decision==="split");
    const exact=sources.map(s=>s.rows.filter(r=>both.some(p=>p[role].sheet.id===r[role]?.id)&&r.key.excess!==null));
    const joint=exact.map(list=>({count:list.filter(r=>r.comparison[role].status==="exact").length,total:list.length}));
    const missing=sources.map(s=>s.summary[role].missing);
    summary[role]={missing,matched:a.submitted.count,sheet:a,html:b,joint};
    md.push("## Slot "+role,"","Missing before matching (sheet, HTML) = "+missing.join(", ")+". Matched "+rate(a.submitted)+".","",
      "| Matched evidence | Sheet | HTML |","|---|---:|---:|");
    const left=metrics(a),right=metrics(b);
    for(const key of Object.keys(left))md.push("|"+key+"|"+left[key]+"|"+right[key]+"|");
    md.push("|Exact on jointly answered numeric cases|"+joint.map(x=>x.total?x.count+"/"+x.total:"unavailable").join("|")+"|","");
  }
  md.push("## Family groups","","|Family|Views|Matched A|Matched B|","|---|---:|---:|---:|");
  for(const f of families)md.push("|"+[f.family,f.views,f.matchedA,f.matchedB].join("|")+"|");
  return {label,summary,rows,markdown:md.join("\n")};
}

export function saveComparison(sheet,html,folder,simulated=false){
  const result=compare(sheet,html,simulated);
  mkdirSync(folder,{recursive:true});
  const dest=mkdtempSync(join(folder,result.label+"-"));
  writeFileSync(join(dest,"matched.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600});
  writeFileSync(join(dest,"summary.md"),result.markdown,{mode:0o600});
  return dest;
}

if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const root="outputs/baseline";
  const [command,arg,file]=process.argv.slice(2);
  if(command==="generate")generate(join(root,"packets"));
  else if(command==="collect"&&file)accept(root,arg,file);
  else if(command==="compare"&&arg)
    console.log(saveComparison(join(root,"responses"),arg,join(root,"coordinator")));
  else throw Error("Use generate, collect A|B path/to/id.xlsx, or compare path/to/html/responses");
}
