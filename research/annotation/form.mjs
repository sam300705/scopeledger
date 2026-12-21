// The generated document contains only the assigned projection and the same
// response validator used at collection. A decision never defaults to the key.
import {isDeepStrictEqual} from "node:util";
import {packet, cases, validate, browserSource} from "./schema.mjs";

const embed=value=>JSON.stringify(value).replaceAll("<","\\u003c");

export function render(assigned,opinions=null){
  const item=cases.find(c=>packet(c.id,assigned.slot).id===assigned.id);
  if(!item||!isDeepStrictEqual(assigned,packet(item.id,assigned.slot)))throw Error("Unknown or altered assignment");
  if(assigned.slot==="J"){
    if(!opinions?.A||!opinions?.B)throw Error("Both first passes required");
    for(const slot of ["A","B"])validate(packet(item.id,slot),opinions[slot]);
  }else if(opinions!==null)throw Error("Independent reviews cannot include first passes");
  const prior=opinions?{A:opinions.A,B:opinions.B}:null;
  return documentSource+'<script>"use strict";\n'+browserSource+'\n('+review.toString()+')('+
    embed(assigned)+','+embed(prior)+',validate);</script></body></html>';
}

// All user and source text is inserted through plain text DOM APIs.
function review(p,prior,check){
  const started=performance.now();
  const get=id=>document.getElementById(id);
  const form=get("form");
  const fields=form.elements;
  const text=(tag,value)=>{
    const el=document.createElement(tag);
    el.textContent=value;
    return el;
  };
  const human=v=>v.replaceAll("_"," ").toLowerCase();
  const role=prior?"Adjudicator":"Reviewer "+p.slot;
  get("role").textContent=role+" · "+p.id;
  get("request").textContent=p.request;
  get("details").append(
    text("div",p.contract+" · "+p.obligation+" · "+p.period+" · "+p.language),
    text("div","Action ["+p.start+", "+p.end+") · "+p.action),
    text("div",p.demand===null?"No countable demand":"Requested quantity · "+p.demand+" ("+p.unit+")"),
    text("div","Effective through "+p.T+" · Known through "+p.K)
  );
  get("rule").textContent=p.rule;
  if(prior){
    get("decisionHeading").textContent="Your adjudication";
    get("rationaleLabel").textContent="Explain your resolution using the cited sources";
    get("opinions").hidden=false;
    const display=value=>value===null?"No quantity":String(value||"—");
    const citationList=pass=>pass.citations.map(c=>
      c.side+" · "+c.id+" ["+c.start+", "+c.end+") “"+c.quote+"”").sort().join("\n");
    const list=get("differences");
    for(const key of ["label","covered","excess","citations","completeness","question","work","exception","confidence","rationale","next"]){
      const [a,b]=[prior.A,prior.B].map(pass=>key==="citations"?citationList(pass):display(pass[key]));
      const row=text("section","");
      const gap=key==="completeness"&&(a!=="complete"||b!=="complete")||key==="question"&&(prior.A.question||prior.B.question);
      if(a!==b||gap)row.classList.add("flag");
      row.append(text("h3",key+(a===b?"":" · differs")+(gap?" · check missing facts":"")),
        text("div","A · "+a),text("div","B · "+b));
      list.append(row);
    }
  }

  const sources=p.evidence.map((e,i)=>{
    const block=text("fieldset","");
    block.className="record";
    block.append(text("legend",e.id),text("small","Effective "+e.effective+" · Recorded "+e.recorded),
      text("p",e.text));
    const controls=get("citation").content.cloneNode(true);
    const [side,start,end]=["select","input:first-of-type","[data-end]"].map(s=>controls.querySelector(s));
    const range=controls.querySelector(".range");
    const points=Array.from(e.text);
    const quote=controls.querySelector("output");
    for(const input of [start,end])input.max=points.length;
    end.value=points.length;
    function read(){
      const a=start.valueAsNumber,b=end.valueAsNumber;
      return {id:e.id,side:side.value,start:a,end:b,quote:points.slice(a,b).join("")};
    }
    function preview(){
      range.hidden=!side.value;
      start.disabled=end.disabled=!side.value;
      const c=read();
      quote.textContent=c.start<c.end?"“"+c.quote+"”":"End must be greater than start.";
    }
    block.addEventListener("input",preview);
    block.append(controls);
    get("records").append(block);
    preview();
    return ()=>side.value?read():null;
  });

  function adjust(){
    const uncertain=["AMBIGUOUS","INSUFFICIENT_EVIDENCE"].includes(fields.label.value);
    const numeric=p.demand!==null&&!uncertain&&fields.label.value!=="";
    get("allocation").hidden=get("allocation").disabled=!numeric;
    fields.question.required=uncertain;
    get("questionHint").textContent=uncertain?"Required for unresolved scope":"Optional";
  }
  fields.label.onchange=adjust;
  adjust();
  let dirty=false,locked=false,pending=null;
  form.oninput=()=>{dirty=true};
  window.onbeforeunload=event=>{
    if(dirty&&!locked){
      event.preventDefault();
      event.returnValue=true;
    }
  };
  const modal=get("confirm");
  form.onsubmit=event=>{
    event.preventDefault();
    if(locked)return;
    const values=Object.fromEntries(new FormData(form));
    const {schema,id,slot,version,unit}=p;
    const response={schema,id,slot,version,unit,revision:1,...values,
      covered:values.covered===undefined?null:Number(values.covered),
      excess:values.excess===undefined?null:Number(values.excess),
      citations:sources.map(read=>read()).filter(Boolean),
      submittedAt:new Date().toISOString(),elapsedMs:Math.round(performance.now()-started)};
    try{check(p,response)}catch(error){
      get("error").textContent=error.message;
      get("error").focus();
      return;
    }
    get("error").textContent="";
    pending=response;
    const summary=get("summary");
    summary.replaceChildren(text("h3",human(response.label)),
      text("p",response.covered===null?"No numerical allocation":response.covered+" covered · "+response.excess+" additional"),
      text("p",response.completeness+" history · "+response.work+" work · "+response.confidence+" confidence"));
    for(const c of response.citations)
      summary.append(text("p",c.side+" · "+c.id+" ["+c.start+", "+c.end+") “"+c.quote+"”"));
    for(const key of ["exception","rationale","question","next"])
      if(response[key])summary.append(text("strong",key),text("p",response[key]));
    modal.showModal();
  };
  get("edit").onclick=()=>modal.close();
  get("finalize").onclick=()=>{
    if(locked||!modal.open)return;
    pending.submittedAt=new Date().toISOString();
    pending.elapsedMs=Math.round(performance.now()-started);
    const link=get("download");
    link.href=URL.createObjectURL(new Blob([JSON.stringify(pending,null,2)],{type:"application/json"}));
    link.download="annotation-"+p.id+".json";
    locked=true;
    get("answers").disabled=true;
    modal.close();
    get("receipt").hidden=false;
    link.focus();
    link.click();
  };
}

const documentSource=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>ScopeLedger · Fictional training exercise</title>
<style>
*{box-sizing:border-box}
body{background:#eef3f4;color:#1a3341;margin:0;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
main{margin:auto;max-width:1200px;padding:clamp(12px,3vw,36px)}
header{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.5rem;color:#065e58;font-weight:700}
h1,h2,h3,p{margin:0 0 .6em}h1{font-size:clamp(1.4rem,4vw,2rem);line-height:1.25}
h2{font-size:1.25rem}h3{font-size:1rem;text-transform:capitalize}
aside,article,dialog,#receipt,#opinions{background:white;border:1px solid #cbd8dd;border-radius:14px;padding:clamp(14px,2vw,24px)}
aside{background:#103747;color:white;margin:1.25rem 0}
#details{font-size:.94rem;color:#d7eeee}
#rule{margin:1em 0 0;border-top:1px solid #62989b;padding-top:.8em}
.columns,#differences section{display:grid;grid-template-columns:1.2fr 1fr;gap:1rem;align-items:start}
.columns>*,#differences div{min-width:0}
#opinions{margin-bottom:1rem}
#differences section{padding:.75rem;border-top:1px solid #cbd8dd;gap:.5rem}
#differences h3{grid-column:1/-1;margin:0}
#differences div,p,output,h1{white-space:pre-wrap}
.flag{background:#fff3d6;color:#673a14}
fieldset,legend{min-width:0;padding:0;margin:0;border:0}
label,legend{display:block;font-weight:600}
.record{margin-top:1.3rem;border-left:3px solid #bdd6d6;padding-left:.9rem}
small{display:block;font-size:.875rem;color:#40596a;margin:.1rem 0 .5rem;font-weight:400}
input,textarea,select,button{display:block;width:100%;font:inherit;font-weight:400;padding:10px;border:1px solid #71909c;border-radius:7px;color:inherit;background:white;margin:.25rem 0 1rem;min-width:0}
textarea{resize:vertical}button{background:#056059;color:white;font-weight:700;cursor:pointer;border:0;margin-bottom:.25rem}
button:disabled{background:#516472}
#edit{background:#e7eeee;color:#123e43}#error{color:#9b192c;font-weight:bold}
:focus-visible{outline:3px solid #be4b00;outline-offset:3px}
output{display:block;background:#e6f3ee;padding:10px}
.twins{display:flex;gap:.8rem}.twins>*{min-width:0;flex:1}
dialog{width:min(94%,540px);color:inherit}dialog::backdrop{background:#102d40aa}
#receipt{margin-top:1rem}a{color:#065e58}
@media(max-width:800px){.columns,#differences section{grid-template-columns:1fr}}
</style></head>
<body><main>
<header><span>ScopeLedger / Fictional practice</span><span id="role"></span></header>
<aside><h1 id="request"></h1><div id="details"></div><p id="rule"></p></aside>
<section id="opinions" hidden><h2>Locked first passes</h2>
<p>Check differences and missing facts. You may reach a different conclusion from both reviewers.</p>
<div id="differences"></div></section>
<form id="form" autocomplete="off">
<fieldset id="answers"><div class="columns">
<article><h2>Visible evidence</h2>
<p>Cite at least one record. Select how each source bears on your conclusion. Use the full quotation or adjust its bounds.</p>
<small>Positions count Unicode code points from zero. The end position is excluded. All dates use UTC.</small>
<div id="records"></div></article>
<article><h2 id="decisionHeading">Your independent decision</h2>
<p>Use the visible records only. Keep all entries fictional. Never include personal details.</p>
<label>History at both cutoffs
<select required name="completeness"><option value="">Choose…</option><option value="complete">Complete</option><option value="incomplete">Incomplete</option><option value="uncertain">Uncertain</option></select></label>
<label>Type of work
<select required name="work"><option value="">Choose…</option><option value="new">New work</option><option value="defect">Defect correction</option><option value="unclear">Unclear</option></select></label>
<label>Scope classification
<select required name="label"><option value="">Choose…</option><option value="IN_SCOPE">In scope</option><option value="OUT_OF_SCOPE">Out of scope</option><option value="PARTIALLY_IN_SCOPE">Partially in scope</option><option value="AMBIGUOUS">Ambiguous</option><option value="INSUFFICIENT_EVIDENCE">Insufficient evidence</option></select></label>
<fieldset id="allocation" hidden>
<legend>Allocation of current demand</legend>
<small>Exclude earlier deficits. Additional units require review before any charge.</small>
<div class="twins"><label>Covered<input required type="number" name="covered" min="0" step="1"></label>
<label>Additional<input required type="number" name="excess" min="0" step="1"></label></div></fieldset>
<label>Applicable exceptions (enter “none” if absent)<input required maxlength="2000" name="exception"></label>
<label>Confidence<select required name="confidence"><option value="">Choose…</option><option>low</option><option>medium</option><option>high</option></select></label>
<label><span id="rationaleLabel">Rationale based on your citations</span><textarea required maxlength="2000" name="rationale" rows="4"></textarea></label>
<label>Clarification question <small id="questionHint"></small><textarea maxlength="2000" name="question" rows="2"></textarea></label>
<label>Recommended next action<input required maxlength="2000" name="next"></label>
<small>Drafts stay in this tab. Closing it discards unsaved entries. The download records UTC submission time and elapsed time including pauses.</small>
<p id="error" tabindex="-1" role="alert"></p>
<button type="submit">Review before export</button></article>
</div></fieldset></form>
<div id="receipt" role="status" hidden>Finalized in this tab. Send the JSON privately to your coordinator. <a id="download">Download the same file again</a></div>
<dialog id="confirm" aria-labelledby="heading"><h2 id="heading">Confirm this decision</h2>
<div id="summary"></div>
<p>Finalizing locks this tab. Keep your download for private collection.</p>
<button id="edit" autofocus>Return to editing</button>
<button id="finalize">Finalize and download JSON</button></dialog>
<template id="citation">
<label>Citation role<select><option value="">Uncited</option><option value="support">Supports my decision</option><option value="oppose">Opposes my decision</option></select></label>
<div class="range" hidden>
<div class="twins"><label>Start<input type="number" min="0" required value="0"></label>
<label>End<input data-end type="number" min="1" required></label></div>
<output></output></div></template>
</main>`;
