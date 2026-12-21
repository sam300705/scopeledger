// Static rendering from aggregate statistics only. No raw prompts, answers,
// citations, file paths, program code or external assets travel with the page.
const escape=value=>String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
  .replaceAll('"',"&quot;").replaceAll("'","&#39;");
const name=k=>String(k).replaceAll("_"," ").replaceAll("."," · ").replace(/([a-z])([A-Z])/g,"$1 $2")
  .replace(/^./,s=>s.toUpperCase());
const value=x=>{
  if(x==null)return "Unavailable";
  if(typeof x==="boolean")return x?"Yes":"No";
  if(typeof x==="number")return Number.isFinite(x)?String(Number(x.toFixed(3))):"Unavailable";
  if(typeof x==="object"&&"percent" in x)return (x.percent==null?"Unavailable":value(x.percent)+"%")+
    " ("+value(x.count)+"/"+value(x.total)+")";
  return typeof x==="string"?x:"Unavailable";
};
const union=objects=>[...new Set(objects.flatMap(o=>Object.keys(o??{})))];
function table(title,head,rows){
  if(!rows.length)return "<p>"+escape(title)+" · Unavailable</p>";
  const row=(cells,header)=>"<tr>"+cells.map((v,i)=>{
    const text=escape(value(v));
    return header?'<th scope="col">'+text+'</th>':i===0?'<th scope="row">'+text+'</th>':'<td>'+text+'</td>';
  }).join("")+"</tr>";
  return '<div class="scroll" role="region" tabindex="0" aria-label="'+escape(title)+'"><table><caption>'+
    escape(title)+'</caption><thead>'+row(head,true)+'</thead><tbody>'+rows.map(r=>row(r,false)).join("")+'</tbody></table></div>';
}
function sideBySide(armNames,title,objects,keys=union(objects)){
  return table(title,["Measure",...armNames],keys.map(k=>[name(k),...objects.map(o=>o?.[k])]));
}
function confusion(armNames,c,index){
  const labels=c.labels.map(l=>name(l).toLowerCase());
  return table(armNames[index]+" · Reference rows, predicted columns",["Scope",...labels],
    labels.map((l,i)=>[l,...c.matrix[i]]))+
    table(armNames[index]+" · Class detail",["Scope","Support","Precision","Recall","F1"],
      c.labels.map((l,i)=>{
        const p=c.perClass[l];
        return [labels[i],p.support,p.precision,p.recall,p.f1];
      }));
}
function confidence(arms,candidate,compare){
  const stats=arms.map(a=>a.confidence);
  return compare("Label accuracy by confidence",stats.map(c=>c.distribution))+
    compare("Calibration",stats,["highConfidenceError","probabilities","brier","calibrationError"])+
    table("Selective decisions",["Minimum confidence","A0 coverage","A0 risk",candidate+" coverage",candidate+" risk"],
      stats[0].curve.map(({threshold},i)=>[name(threshold),...stats.flatMap(s=>[s.curve[i].coverage,s.curve[i].risk])]));
}
function differences(c,candidate){
  const {overall,intervals,byFamily,leaveOneOut}=c;
  const keys=Object.keys(intervals);
  const group=(title,rows)=>table(title,["Measure",...rows.map(r=>r.family??r.omitted)],
    keys.map(k=>[name(k),...rows.map(r=>r.difference[k])]));
  return '<p>Paired bootstrap · '+escape(c.replicates)+' whole-family draws · seed '+escape(c.seed)+
    '. Differences are '+escape(candidate)+' minus A0, in percentage points for rates and milliseconds for time.</p>'+
    table("Matched estimates and 95% percentile intervals",["Measure","A0",candidate,"Difference","Lower","Upper","Undefined draws"],
      keys.map(k=>[name(k),overall.A0[k],overall.A1[k],overall.difference[k],intervals[k].lower,
        intervals[k].upper,intervals[k].undefinedReplicates]))+
    group("Difference within each family",byFamily)+group("Difference after omitting each named family",leaveOneOut);
}
function operations(o,armNames,compare){
  const arms=[o.A0,o.A1];
  const keys=union(arms).filter(k=>k!=="hypothetical"&&arms.every(a=>a[k]==null||typeof a[k]!=="object"));
  const sensitivity=arms.flatMap((a,i)=>(a.hypothetical??[]).map(x=>[armNames[i],x.hourlyINR,x.perDecisionINR]));
  return compare("Workflow inputs and derived totals",arms,keys)+table("Hypothetical sensitivity",["Arm","INR per hour","INR per decision"],sensitivity);
}
const style=`
*{box-sizing:border-box}
body{margin:0;background:#f1f4f5;color:#152d37;font:1rem/1.5 system-ui,sans-serif}
header{background:#122f39;color:white;padding:2em 0}
.wrap,main{max-width:70rem;margin:auto;padding-inline:clamp(1rem,4vw,3rem)}
h1{font-size:clamp(1.8rem,5vw,3.25rem);letter-spacing:-.04em;line-height:1.08;margin:.45em 0}
h2{font-size:1.4rem;margin:0;line-height:1.25}
p{margin:.6em 0;overflow-wrap:anywhere}
.brand{color:#a9e5cf;font-weight:700;letter-spacing:.07em;font-size:.84rem}
.warning{text-align:center;background:#ffdd9c;color:#523100;font-weight:800;padding:.65em}
dl{display:grid;grid-template-columns:repeat(4,1fr);gap:1em;margin:1.6em 0 0}
dt{color:#c0d6de;font-size:.9rem} dd{margin:0;font-size:1.8rem;font-weight:700}
nav{display:flex;flex-wrap:wrap;gap:.4em 1.2em;margin:1em 0}
a{color:#075b53;text-underline-offset:.22em;font-weight:600}
:focus-visible{outline:3px solid #bc5000;outline-offset:2px}
section{background:white;border:1px solid #cfdbdf;border-radius:.65rem;padding:clamp(.85rem,3vw,1.6rem);margin:1rem 0}
.call{border-left:.45rem solid #12745c}.blocked{border-left-color:#b63422}
summary{cursor:pointer;font-weight:700;color:#075b53;padding:.7em 0}
.scroll{overflow:auto;margin:1em 0}
table{border-collapse:collapse;width:100%;font-size:.91rem;text-align:right;font-variant-numeric:tabular-nums}
caption{text-align:left;font-weight:700;padding:.3em 0 .5em}
th,td{padding:.52em .72em;border-bottom:1px solid #dce5e8;overflow-wrap:break-word}
th:first-child{text-align:left}
thead{background:#e1efed;color:#124f48}
tbody th{font-weight:500;min-width:8rem}
tbody tr:nth-child(even){background:#f6f9fa}
tbody td{min-width:5.5rem}
tbody tr:hover{background:#e3f2f6}
@media(max-width:38rem){dl{grid-template-columns:1fr 1fr}th,td{padding:.45em}}
@media print{nav{display:none}header,body,dt,.brand{color:black;background:white}.scroll{overflow:visible}table{font-size:8pt}tr{break-inside:avoid}}
`;

export function dashboard(report){
  const {dataset:d,comparison:c}=report;
  const candidate=Object.keys(report.arms).find(k=>k!=="A0");
  const challenger=candidate==="A1"?"Checklist":candidate;
  const armNames=["A0 · Spreadsheet",candidate==="A1"?"A1 · Checklist":candidate];
  const compare=sideBySide.bind(null,armNames);
  const arms=[report.arms.A0,report.arms[candidate]];
  const fields=k=>arms.map(a=>a[k]);
  const blocked=arms.some(a=>a.evidence.safetyBlocked);
  const units=union(fields("units"));
  const badges=[[d.decisions,"Decisions"],[report.matched,"Matched decisions"],[d.families,"Training families"],[d.independent,"Independent families"]];
  const panels=[
    ["scope","Scope decisions",
      compare("Response status and accuracy",fields("classification"),
        ["missing","invalid","accuracy","accuracyScheduled","decisionCoverage","modelAbstention","appropriateAbstention","unsupportedCertainty"])+
      '<p>Macro F1 and balanced accuracy are percentages. The matrices include valid submissions only.</p>'+
      compare("Class averages",fields("classification"),["macroF1","balancedAccuracy"])+
      '<details><summary>Confusion matrices and per-class scores</summary>'+fields("classification").map(confusion.bind(null,armNames)).join("")+'</details>'],
    ["units","Coverage and extra units",
      '<p>Eligible cases have numeric references and valid outputs. Answered cases also have numeric predictions. A deferred split stays unknown. Extra units require review and never authorize billing.</p>'+
      (units.map(k=>compare(name(k)+" · separate unit totals",arms.map(a=>a.units[k]))).join("")||"<p>Unavailable</p>")],
    ["evidence","Evidence and safety",compare("Citation checks",fields("evidence"))],
    ["history","Historical reasoning",compare("Errors by scenario tag",fields("temporal"))+compare("Counterfactual pairs",fields("pairs"))],
    ["confidence","Confidence and uncertainty",'<p>Risk is the error rate among selected definitive decisions. Qualitative confidence alone cannot establish probabilities.</p>'+confidence(arms,candidate,compare)],
    ["families","Family comparisons",differences(c,candidate)],
    ["effort","Effort and cost",'<p>Times are in milliseconds. Scripted timings and hypothetical prices cannot establish savings. Simulated runs contain no measured reviewer costs.</p>'+operations(c.operations,armNames,compare)]
  ];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>ScopeLedger · Evaluation rehearsal</title><style>${style}</style></head>
<body><div class="warning">${escape(report.warning)}</div>
<header><div class="wrap"><div class="brand">SCOPELEDGER / SCOPECHANGEBENCH V2</div><h1>Spreadsheet vs. ${escape(challenger)}</h1>
<p>${escape(report.mode)} · ${escape(d.provenance)}</p>
<dl>${badges.map(([n,k])=>'<div><dt>'+k+'</dt><dd>'+escape(value(n))+'</dd></div>').join("")}</dl></div></header>
<main><nav aria-label="Report sections">${panels.map(([id,title])=>'<a href="#'+id+'">'+title+'</a>').join("")}</nav>
<section class="call${blocked?" blocked":""}"><h2>Research decision · ${escape(name(report.decision))}</h2>
<p>Hypothetical screen · ${escape(name(c.screen))}</p>
<p>${blocked?"Safety checks blocked this run.":"No critical citation failure was flagged."} ${escape(c.warning??"")}</p>
<p>Public exercises cannot establish product superiority, commercial value or permission to deploy.</p>
<p>Rates show the numerator and denominator in parentheses. Unavailable means the observation or denominator is missing.</p></section>
${panels.map(([id,title,body])=>'<section id="'+id+'"><h2>'+title+'</h2>'+body+'</section>').join("")}
</main></body></html>`;
}
