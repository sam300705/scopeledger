"use client";
import {EntitlementPanel} from "@/features/entitlements/panel";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {PinnedEvidence} from "./evidence";
import {EstimatePanel} from "@/features/commercial/editor";
import {Button} from "@/components/ui/button";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger} from "@/components/ui/dialog";
import type {Change,Role} from "@/lib/domain";
import type {Snapshot} from "@/features/contracts/model";
import {infer} from "@/features/retrieval/infer";
import {guidance,languageHint,decompose,labels,names,type Analysis,type Entry,type Label} from "./domain";

type Props={onSaved:()=>void;change:Change;workspace:string;role:Role};
type Data={history:{id:string;sequence:number;created_at:string}[];entry:Entry|null;provider:boolean};

async function call<T>(url:string,method="GET",data?:unknown,signal?:AbortSignal){
  const response=await fetch(url,{method,signal,cache:"no-store",
    headers:data?{"Content-Type":"application/json"}:{},body:data?JSON.stringify(data):undefined});
  const result=await response.json() as T & {error?:string};
  if(!response.ok)throw Error(result.error??"Could not load scope analysis.");
  return result;
}

export function AnalysisPanel(props:Props){
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline">Analyze scope</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader>
        <DialogTitle>Scope review · {props.change.title}</DialogTitle>
        <DialogDescription>Check each item against the agreement. Scope review leaves pricing and client approval unchanged.</DialogDescription>
      </DialogHeader>
      <Workbench key={props.change.id} {...props}/>
    </DialogContent>
  </Dialog>;
}

function Workbench({workspace,change,role,onSaved}:Props){
  const query="?"+new URLSearchParams({workspace,project:change.project_id});
  const url="/api/analyses"+query+"&change="+change.id;
  const [items,setItems]=useState(()=>decompose(change.description).join("\n"));
  const [data,setData]=useState<Data>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [selected,setSelected]=useState(0);
  const [revision,setRevision]=useState(0);
  const ongoing=useRef<AbortController|null>(null);
  const run=data?.entry?.result;
  const decision=data?.entry?.review;
  const latest=data?.history[0];
  const canReview=role==="owner"||role==="reviewer";
  useEffect(()=>{
    const controller=new AbortController();
    call<Data>(url,"GET",undefined,controller.signal).then(setData).catch(e=>{
      if(!controller.signal.aborted)setError(e.message);
    });
    return ()=>{controller.abort();ongoing.current?.abort();};
  },[url,revision]);

  async function perform(task:(signal:AbortSignal)=>Promise<void>){
    setBusy(true);setError("");setNotice("");
    const controller=new AbortController();
    ongoing.current=controller;
    try {await task(controller.signal);}
    catch(e){if(!controller.signal.aborted){setError(e instanceof Error?e.message:"Please retry.");setNotice("");}}
    finally {setBusy(false);}
  }
  async function load(signal:AbortSignal,id?:string){
    const result=await call<Data>(url+(id?"&run="+id:""),"GET",undefined,signal);
    setData(result);setSelected(0);
  }
  function analyze(mode:Analysis["mode"]){
    const lines=items.split("\n").map(s=>s.trim()).filter(Boolean);
    if(!lines.length||lines.length>10||lines.some(s=>s.length<2||s.length>1000)){
      setError("Use 1–10 items, each 2–1,000 characters.");return;
    }
    void perform(async signal=>{
      let semantic:{id:string;score:number}[][]|undefined;
      if(mode!=="manual"){
        setNotice("Retrieving evidence on this device…");
        const snapshot=await call<Snapshot>("/api/baselines"+query+"&id="+change.baseline_id,"GET",undefined,signal);
        let worker:Worker|undefined;
        try {
          worker=new Worker("/retrieval-v1/search.js",{type:"module"});
          semantic=[];
          for(const line of lines){
            const matches=await infer(worker,snapshot.terms,line,signal);
            semantic.push(matches.slice(0,10));
          }
        } catch {
          if(signal.aborted)return;
          semantic=undefined;
        } finally {worker?.terminate();}
      }
      setNotice("Saving review material…");
      await call(url,"POST",{items:lines,mode,semantic,sequence:latest?.sequence??0},signal);
      onSaved();
      await load(signal);
      setNotice(mode==="manual"?"Manual review started.":semantic?"Evidence checked. Human review required.":"Semantic retrieval unavailable. Used keywords only.");
    });
  }
  function review(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!run)return;
    const form=new FormData(event.currentTarget);
    const choices=run.request_items.map((_,i)=>String(form.get("item"+i)) as Label);
    const changed=choices.some((label,i)=>label!==run.per_item_classification[i].classification);
    const action=run.mode==="manual"?"manual":form.has("clarify")?"clarify":changed?"correct":"confirm";
    void perform(async signal=>{
      await call(url,"PATCH",{id:run.analysis_id,labels:choices,action,note:form.get("note")},signal);
      onSaved();
      await load(signal);
      setNotice("Human review saved to the request history.");
    });
  }
  const panes=useRef<(HTMLElement|null)[]>([]);
  const item=run?.per_item_classification[selected];
  return <div className="vault">
    {error&&<div role="alert">{error} <Button variant="outline" disabled={busy} onClick={()=>{setError("");setRevision(n=>n+1);}}>Refresh history</Button></div>}
    {notice&&<p role="status">{notice}</p>}
    {busy&&<Button variant="outline" onClick={()=>{ongoing.current?.abort();setNotice("Stopped waiting. Refresh history to check any saved result.");}}>Cancel operation</Button>}
    {!data&&!error&&<p role="status">Loading analysis history…</p>}
    {data&&<nav aria-label="Scope review sections" className="scope-jump">
      {["Request","Evidence","Review"].map((label,i)=><Button key={label} variant="outline" onClick={()=>{
        const pane=panes.current[i];
        pane?.focus({preventScroll:true});pane?.scrollIntoView({block:"start"});
      }}>{label}</Button>)}
    </nav>}
    {data&&<div className="analysis-grid">
      <section tabIndex={-1} aria-label="Client request" ref={el=>{panes.current[0]=el;}}>
        <h2>Client request</h2>
        <small>Recorded <time dateTime={change.created_at}>{new Date(change.created_at).toLocaleString()}</time></small>
        <p className="whitespace-pre-wrap">{change.description}</p>
        <small>{languageHint(change.description)} · English rules. Verify the interpretation before review.</small>
        <details><summary>Original source</summary><p>{change.source}</p></details>
        {canReview&&<EntitlementPanel query={query} change={change.id}/>}
        {role!=="viewer"&&<>
          <label>Request items · one per line
            <textarea rows={6} value={items} disabled={busy} onChange={e=>setItems(e.target.value)}/>
          </label>
          <small>Split or merge lines, edit quantities or remove an item. Running the analysis confirms these lines for a new record.</small>
          {change.baseline_id?<div className="grid gap-2">
            <Button disabled={busy} onClick={()=>analyze("local")}>Analyze items</Button>
            <small>Local MiniLM retrieval and evidence rules. Scores are uncalibrated.</small>
            {data.provider&&<><Button disabled={busy} variant="outline" onClick={()=>analyze("provider")}>Use configured model</Button>
              <small>Sends items and candidate clauses to the configured private service.</small></>}
          </div>:<p>No baseline was linked at creation. Record a manual assessment using the original agreement.</p>}
          {canReview&&<Button disabled={busy} variant="outline" onClick={()=>analyze("manual")}>Start manual review</Button>}
        </>}
        {run&&<label>Analysis history
          <select disabled={busy} value={run.analysis_id} onChange={e=>{
            const id=e.target.value;void perform(signal=>load(signal,id));
          }}>{data.history.map(h=><option key={h.id} value={h.id}>Run {h.sequence} · {h.created_at.slice(0,10)}</option>)}</select>
        </label>}
      </section>
      <section tabIndex={-1} aria-label="Contract evidence" ref={el=>{panes.current[1]=el;}}>
        <h2>Contract evidence</h2>
        {!run&&<p>Run an analysis to see the passages behind each recommendation.</p>}
        {run&&item&&<>
          <label>Inspect item<select value={selected} onChange={e=>setSelected(Number(e.target.value))}>
            {run.request_items.map((text,i)=><option key={i} value={i}>{i+1}. {text.slice(0,60)}</option>)}
          </select></label>
          <p>{item.item}</p>
          {item.quantity&&<p>{item.additional_quantity!=null?"Requested addition":"Requested quantity"} · {item.quantity.value} {item.quantity.unit}</p>}
          {item.contractual_limits?.map(cap=><p key={cap.id}>Reviewed limit · {cap.value} {cap.unit}</p>)}
          {[...item.deadlines,...item.integrations,...item.assumptions].map((s,i)=><small key={i}>Request detail · {s}</small>)}
          {run.mode!=="manual"&&<>
            {!item.retrieval_candidates.length&&<small>No matching evidence.</small>}
          </>}
          <details><summary>Analysis details</summary>
            <p>{run.model_identifier} · {run.retrieval_version}</p>
            <small>Run {run.analysis_id} · {data.entry?.actor} · {data.entry?.created_at}</small>
            <small>Baseline {run.baseline_version_id??"unlinked"}</small>
          </details>
        </>}
        {change.baseline_id?<PinnedEvidence query={query} id={change.baseline_id} item={item} evidence={run?.evidence??[]}/>
          :<p>No pinned agreement. Verify the source manually before deciding.</p>}
      </section>
      <section tabIndex={-1} aria-label="Human review" ref={el=>{panes.current[2]=el;}}>
        <h2>Human review</h2>
        {run&&run.mode!=="manual"&&<p>Recommendation · <strong>{names[run.overall_classification]}</strong></p>}
        {item&&run&&run.mode!=="manual"&&<div className="space-y-2 rounded-lg bg-muted p-3">
          <strong>Item {selected+1} · {names[item.classification]}</strong>
          <p>{item.concise_evidence_based_rationale}</p>
          <p>{guidance[item.classification]}</p>
          <small>Confidence · {run.confidence_status}. Check the cited evidence before deciding.</small>
          {item.missing_information.map((q,i)=><p key={i}>Missing · {q}</p>)}
          {item.unresolved_questions.map((q,i)=><p key={i}>Clarify · {q}</p>)}
        </div>}
        {decision?<div role="status">
          <strong>{names[decision.overall]} · {decision.action}</strong>
          {decision.labels.map((label,i)=><p key={i}>{i+1}. {names[label]}</p>)}
          <p>{decision.note}</p>
          <small>{data.entry?.reviewed_by} · {data.entry?.reviewed_at}</small>
          {latest?.id===run?.analysis_id&&change.status==="pending"&&(role==="owner"||role==="editor")&&
            <div className="mt-3"><EstimatePanel workspace={workspace} change={change}/></div>}
        </div>:run&&canReview&&latest?.id===run.analysis_id?
          <form className="grid gap-3" key={run.analysis_id} onSubmit={review}>
            {run.per_item_classification.map((finding,i)=><label key={i}>Decision {i+1} · {finding.item}
              <select name={"item"+i} defaultValue={run.mode==="manual"?"":finding.classification} required>
                <option value="">Choose scope</option>
                {labels.map(label=><option key={label} value={label}>{names[label]}</option>)}
              </select>
            </label>)}
            {run.mode!=="manual"&&<label className="vault-check"><input type="checkbox" name="clarify"/> Request clarification for ambiguous or missing evidence</label>}
            <label>Review notes<textarea name="note" rows={4} minLength={5} maxLength={1500} required/></label>
            <Button disabled={busy}>Save human review</Button>
          </form>:<p>Only the owner or a reviewer can decide the latest run.</p>}
      </section>
    </div>}
  </div>;
}
