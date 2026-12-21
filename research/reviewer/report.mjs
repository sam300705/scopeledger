import {mkdirSync,mkdtempSync,writeFileSync} from "node:fs";
import {join} from "node:path";

function format(value){
  if(value===null)return "unavailable";
  if(typeof value==="number")return String(Number(value.toFixed(4)));
  if("percent" in value)return value.count+"/"+value.total+" ("+(value.percent===null?"unavailable":value.percent.toFixed(2)+"%")+")";
  return Object.entries(value).map(([k,v])=>k+" "+v).join(", ")||"unavailable";
}

function markdown({label,summary:s,invalid,rows}){
  const lines=["# "+label+" • Private coordinator report","",
    "Fictional cases only. Identity and timing unverified. Extra rounds require review. No billing authorization.","",
    "Paired "+format(s.paired)+" across "+s.families+" project groups. The four Brochure cutoffs are linked.",
    "", "A only "+s.onlyA+" · B only "+s.onlyB+" · Neither "+s.neither+" · Invalid entries "+invalid.length,
    "", "Exact split among joint numeric answers "+format(s.exactSplit),
    "", "Only A abstains "+s.onlyAAbstains+" · Only B abstains "+s.onlyBAbstains];
  for(const field of ["completeness","decision"]){
    const m=s[field];
    lines.push("","## "+field,"","Agreement "+format(m.agreement)+" · Cohen’s κ "+format(m.kappa),"",
      "| A ↓ / B → |"+m.labels.join("|")+"|","|---|"+"---|".repeat(m.labels.length));
    m.matrix.forEach((row,i)=>lines.push("|"+m.labels[i]+"|"+row.join("|")+"|"));
  }
  for(const group of ["Responses","Fictional references"]){
    const section=r=>group==="Responses"?r:r.fictionalReference;
    lines.push("","## "+group,"","|Measure|A|B|","|---|---|---|");
    for(const k of Object.keys(section(s.A))){
      if(k==="fictionalReference")continue;
      lines.push("|"+k+"|"+format(section(s.A)[k])+"|"+format(section(s.B)[k])+"|");
    }
  }
  lines.push("","## Review queue","","March assumes completed batches were accepted and the register was complete. Investigate differences before drawing conclusions.",
    "","|Family|Case|A vs key|B vs key|Flags|","|---|---|---|---|---|");
  for(const r of rows)lines.push([r.family,r.name,r.comparison.A.status,r.comparison.B.status,r.flags.join(", ")||"—"].join(" | "));
  lines.push("","## Validation exceptions","","File numbers follow sorted directory order. Missing includes excluded assignments.","");
  for(const i of invalid)lines.push("- "+[i.role,i.fileNumber,i.problem].filter(Boolean).join(" "));
  return lines.join("\n")+"\n";
}

export function report(coordinator,result,simulated=false){
  mkdirSync(coordinator,{recursive:true,mode:0o700});
  const dir=mkdtempSync(join(coordinator,"evaluation-"));
  const label=simulated?"SIMULATED":"UNVERIFIED";
  const save=(name,data)=>writeFileSync(join(dir,name),data,{flag:"wx",mode:0o600});
  const bundle={label,...result};
  save("summary.md",markdown(bundle));
  save("evaluation.json",JSON.stringify(bundle,null,2)+"\n");
  const reconciliation=result.rows.map(({family,effective,known,A,B})=>({
    family,effective,known,A,B,resolution:null
  }));
  save("reconciliation.json",JSON.stringify({label,reconciliation},null,2)+"\n");
  // Keep the reference and both first passes out of independent resolution.
  const sheet=[["label","family","effectiveUTC","knownUTC","demand","adjudicator","completeness","decision","covered","excess","anchors","rationale","resolvedUTC"]];
  for(const r of result.rows)sheet.push([label,r.family,r.effective,r.known,r.demand,...Array(8).fill("")]);
  save("adjudication.csv",sheet.map(row=>row.join(",")).join("\r\n")+"\r\n");
  return dir;
}
