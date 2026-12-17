"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";
import type {Change} from "@/lib/domain";
import {differences,labels,type Issue,type Feedback,type Proposal} from "./domain";

type Drafts={responses:Feedback[];canIssue:boolean;issues:Issue[];entry:Proposal|null;history:{id:string;sequence:number}[]};
type Estimates={editable:boolean;currency:string;history:{id:string;sequence:number;total:number;scenario:string}[]};

export function ProposalPanel({workspace,change}:{workspace:string;change:Change}){
  const query="?"+new URLSearchParams({workspace,project:change.project_id,change:change.id});
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline">Proposal drafts</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader><DialogTitle>Proposal drafts</DialogTitle>
        <DialogDescription>Review all client-facing text before sharing. Drafts cannot be accepted.</DialogDescription>
      </DialogHeader>
      <Editor key={query} query={query}/>
    </DialogContent>
  </Dialog>;
}

function Editor({query}:{query:string}){
  const path="/api/proposals"+query;
  const [drafts,setDrafts]=useState<Drafts>();
  const [quotes,setQuotes]=useState<Estimates>();
  const [comparison,setComparison]=useState<Proposal>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    Promise.all([path,"/api/estimates"+query].map(async url=>{
      const res=await fetch(url,{signal:controller.signal});
      if(!res.ok)throw Error();
      return res.json();
    })).then(([d,q])=>{setDrafts(d as Drafts);setQuotes(q as Estimates);})
      .catch(()=>{if(!controller.signal.aborted)setError("Unable to load proposals.");});
    return ()=>controller.abort();
  },[path,query]);
  if(!drafts||!quotes)return <p role="status">{error||"Loading drafts…"}</p>;
  const d=drafts.entry;
  const history=drafts.history;
  const issue=drafts.issues.find(i=>i.proposal_id===d?.id);
  const canIssue=drafts.canIssue&&quotes.editable;
  const changes=d&&comparison?differences(comparison,d):[];
  const metadata=drafts;
  const money=(n:number)=>quotes.currency+" "+(n/100).toFixed(2);
  async function run(action:()=>Promise<void>){
    setBusy(true);setError("");
    try{await action();}catch(e){setError(e instanceof Error?e.message:"Could not complete the action.");}
    finally{setBusy(false);}
  }
  async function save(form:HTMLFormElement){
    const {estimate,...details}=Object.fromEntries(new FormData(form));
    const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({sequence:history[0]?.sequence??0,estimate,details})});
    if(!res.ok)throw Error((await res.json() as {error:string}).error);
    const entry=await res.json() as Proposal;
    setComparison(undefined);setDrafts({...metadata,responses:[],entry,history:[{id:entry.id,sequence:entry.version},...history]});
  }
  async function select(id:string,compare=false){
    const res=await fetch(path+"&id="+encodeURIComponent(id));
    if(!res.ok)throw Error("Draft unavailable.");
    const result=await res.json() as Drafts;
    if(compare)setComparison(result.entry??undefined);
    else{setDrafts(result);setComparison(undefined);}
  }
  async function publish(id:string,form?:HTMLFormElement){
    const payload=form?{action:"issue",id,confirmed:true,...Object.fromEntries(new FormData(form))}:{action:"revoke",id};
    const response=await fetch(path,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    if(!response.ok)throw Error((await response.json() as {error:string}).error);
    await select(id);
  }
  async function download(entry:Proposal){
    const {proposalPdf}=await import("./pdf");
    const bytes=await proposalPdf(entry,issue,metadata.responses);
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:"application/pdf"}));
    link.download=(issue?.status??"Draft")+"-"+entry.id.slice(0,8)+"-v"+entry.version+".pdf";
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  const selectStyle="block h-10 w-full rounded-md border px-2";
  return <div className="min-w-0 space-y-4">
    {error&&<p role="alert" className="text-destructive">{error}</p>}
    {d&&<div className="flex flex-wrap items-end gap-3">
      <label>Saved drafts<select className={selectStyle} disabled={busy} value={d.id} onChange={e=>void run(()=>select(e.target.value))}>
        {history.map(h=><option key={h.id} value={h.id}>Version {h.sequence}</option>)}
      </select></label>
      {history.length>1&&<label>Compare with<select className={selectStyle} value={comparison?.id??""} disabled={busy} onChange={e=>{
        const id=e.target.value;
        if(id)void run(()=>select(id,true));else setComparison(undefined);
      }}>
        <option value="">Select version</option>
        {history.filter(h=>h.id!==d.id).map(h=><option key={h.id} value={h.id}>Version {h.sequence}</option>)}
      </select></label>}
      <Button disabled={busy} onClick={()=>void run(()=>download(d))}>{issue?"Download proposal PDF":"Download draft PDF"}</Button>
    </div>}
    {comparison&&d&&<section className="space-y-2 rounded-lg border p-4">
      <h3>Version {comparison.version} → Version {d.version}</h3>
      {!changes.length&&<p>No differences in compared terms.</p>}
      {changes.map(c=><div key={c.label} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
        <strong>{c.label}</strong><p>Before · {c.before}</p><p>After · {c.after}</p>
      </div>)}
    </section>}
    {issue&&<p role="status">Version {d?.version} · {issue.status} · {issue.email} · {issue.issued_at.slice(0,10)}</p>}
    {issue&&issue.status!=="revoked"&&<a className="block underline" href={"/portal?id="+issue.proposal_id} target="_blank" rel="noreferrer">Recipient portal link</a>}
    {drafts.responses.map(r=><p key={r.sequence} className="break-words"><strong>{r.action} · {r.created_at}</strong> {r.message}</p>)}
    {canIssue&&d&&issue&&["issued","expired"].includes(issue.status)&&
      <Button variant="outline" disabled={busy} onClick={()=>{if(window.confirm("Revoke this issued version?"))void run(()=>publish(d.id));}}>Revoke proposal</Button>}
    {canIssue&&d&&!issue&&history[0]?.id===d.id&&<details key={d.id} className="rounded-lg border p-4">
      <summary>Issue saved version {d.version}</summary>
      <form className="mt-3 grid gap-3" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;void run(()=>publish(d.id,form));}}>
        <p>Verify the recipient’s account ID through a trusted channel. Issuing replaces the previous issue and locks manual decisions. Email depends on workspace delivery settings.</p>
        <label>Authorized contact email<Input name="email" type="email" required/></label>
        <label>Recipient account ID<Input name="account" required/></label>
        <label><input type="checkbox" required/> I checked the saved terms, price, references and recipient.</label>
        <Button disabled={busy}>Issue proposal</Button>
      </form>
    </details>}
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
      {quotes.editable&&quotes.history.length>0?<form key={d?.id} onSubmit={e=>{e.preventDefault();const form=e.currentTarget;void run(()=>save(form));}}>
        <fieldset disabled={busy} className="grid min-w-0 gap-3 text-sm">
          <legend className="mb-2 font-semibold">{d?"Revise from version "+d.version:"New proposal"}</legend>
          <label>Reviewed estimate<select className={selectStyle} name="estimate" required defaultValue="">
            <option disabled value="">Choose an estimate</option>
            {quotes.history.map(q=><option key={q.id} value={q.id}>V{q.sequence} · {q.scenario} · {money(q.total)}</option>)}
          </select></label>
          <label>Agency contact<Input name="contact" required type="email" defaultValue={d?.details.contact}/></label>
          <label>Proposed expiry<Input name="expires" required type="date" defaultValue={d?.details.expires}/></label>
          {(Object.keys(labels) as (keyof typeof labels)[]).map(k=><label key={k}>{labels[k]}
            <Textarea name={k} defaultValue={d?.details[k]} maxLength={1600} required/>
          </label>)}
          <Button type="submit">Save proposal version</Button>
        </fieldset>
      </form>:<p>{quotes.editable?"Save a reviewed commercial estimate to start.":"Draft editing is closed."}</p>}
      {d&&<article className="min-w-0 space-y-3 rounded-xl border p-5 text-sm [overflow-wrap:anywhere]" style={{borderTop:"5px solid "+d.brand}}>
        <p className="font-semibold">{issue?"Proposal":"Saved draft"} · Version {d.version}</p>
        <h3 className="text-xl font-semibold">{d.agency} · {d.project}</h3>
        <p>{d.details.contact} · {d.client} · Expires {d.details.expires}</p>
        <p>{d.request}</p><strong>{d.classification.replaceAll("_"," ")}</strong>
        {d.lines.map((l,i)=><p key={i}>{l.description} · {l.minutes} min · {money(l.gross)}</p>)}
        <p>Discount {money(d.discount)} · Absorbed {money(d.absorbed)} · Tax {money(d.tax)}</p>
        <p className="text-lg font-semibold">Total {money(d.total)}</p>
        <p>Estimated impact {d.delay} days</p>
        {(Object.keys(labels) as (keyof typeof labels)[]).map(k=><section key={k}><h4 className="font-semibold">{labels[k]}</h4><p className="whitespace-pre-wrap">{d.details[k]}</p></section>)}
      </article>}
    </div>
  </div>;
}
