"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Textarea} from "@/components/ui/textarea";
import {differences,labels,type Feedback,type Proposal,type Issue} from "./domain";

type Data={versions:Proposal[];issue:Issue;responses:Feedback[]};
const actions={comment:"Comment",clarification:"Ask for clarification",revision:"Request revision",approved:"Approve proposal",rejected:"Decline proposal"};

export default function Portal({id}:{id:string}){
  const path="/api/portal?id="+id;
  const [data,setData]=useState<Data>();
  const [status,setStatus]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [action,setAction]=useState<keyof typeof actions>("comment");
  const [compare,setCompare]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    fetch(path,{cache:"no-store",signal:controller.signal}).then(async res=>{
      if(res.ok)setData(await res.json() as Data);
      else setStatus(res.status);
    }).catch(()=>{if(!controller.signal.aborted)setStatus(503);});
    return ()=>controller.abort();
  },[path]);
  const d=data?.versions.find(v=>v.id===id);
  if(!d||!data)return <main className="mx-auto max-w-lg space-y-5 p-8">
    <h1 className="text-2xl font-semibold">ScopeLedger · Client portal</h1>
    {!status?"Opening proposal…":status===401?<a className="underline" href={"/api/auth/login?proposal="+id}>Sign in to review this proposal</a>:
      <p>Proposal unavailable. Check the link and recipient account with the agency.</p>}
  </main>;
  const {issue,versions,responses}=data;
  const closed=issue.status!=="issued";
  const final=action==="approved"||action==="rejected";
  const other=versions.find(v=>v.id===compare);
  const money=(n:number)=>d.currency+" "+(n/100).toFixed(2);
  async function submit(form:HTMLFormElement){
    setBusy(true);setError("");
    const values=new FormData(form);
    try{
      const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({sequence:responses.length,action,message:values.get("message"),confirmed:values.has("confirm")})});
      if(res.status===404||res.status===401){setData(undefined);setStatus(res.status);return;}
      if(!res.ok)throw Error("Refresh the proposal and check the latest response before retrying.");
      window.location.reload();
    }catch{setError("Reload to verify the latest response before retrying.");setBusy(false);}
  }
  async function download(){
    setBusy(true);setError("");
    try{
      const res=await fetch(path,{cache:"no-store"});
      if(!res.ok){setData(undefined);setStatus(res.status);return;}
      const latest=await res.json() as Data;
      const {proposalPdf}=await import("./pdf");
      const bytes=await proposalPdf(latest.versions.find(v=>v.id===id)!,latest.issue,latest.responses);
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:"application/pdf"}));
      link.download="Proposal-"+id+".pdf";
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{setError("Unable to generate the PDF. Contact the agency for a copy.");}
    finally{setBusy(false);}
  }
  return <main className="mx-auto max-w-3xl space-y-6 p-5 [overflow-wrap:anywhere] sm:p-10">
    <a className="underline" href="/portal">Assigned proposals</a>
    <header className="space-y-2 border-t-4 pt-5" style={{borderColor:d.brand}}>
      <p>{d.agency} · {d.details.contact}</p>
      <h1 className="text-3xl font-semibold">{d.project}</h1>
      <p>{d.client} · Version {d.version} · <strong>{issue.status}</strong></p>
      <p>Issued {issue.issued_at.slice(0,10)} · Expires {d.details.expires} ({issue.zone})</p>
      <Button disabled={busy} onClick={download}>Download proposal and responses</Button>
    </header>
    {versions.length>1&&<section className="space-y-3">
      <nav className="flex flex-wrap gap-3">{versions.map(v=><a key={v.id} className="underline" href={"/portal?id="+v.id}>Version {v.version}</a>)}</nav>
      <label>Compare with <select className="rounded border p-2" value={compare} onChange={e=>setCompare(e.target.value)}>
        <option value="">Select version</option>
        {versions.filter(v=>v.id!==id).map(v=><option key={v.id} value={v.id}>Version {v.version}</option>)}
      </select></label>
      {other&&<p>Version {other.version} → Version {d.version}</p>}
      {other&&differences(other,d).map(c=><p key={c.label} className="whitespace-pre-wrap"><strong>{c.label}</strong> {c.before} → {c.after}</p>)}
      {other&&!differences(other,d).length&&<p>No differences in compared terms.</p>}
    </section>}
    <section><h2 className="font-semibold">Request · {d.classification.replaceAll("_"," ")}</h2><p>{d.request}</p></section>
    <section className="space-y-3 rounded-xl border p-4">
      <h2 className="font-semibold">Deliverables · {d.minutes} minutes</h2>
      {d.lines.map((l,i)=><div key={i} className="border-b pb-2"><p>{l.description}</p>
        <p>{l.minutes} min · {l.pricing==="fixed"?"Fixed":money(l.price)+"/hour"} · {money(l.gross)}</p></div>)}
      <p>Subtotal {money(d.gross)} · Discount {money(d.discount)} · Absorbed {money(d.absorbed)} · Tax {money(d.tax)}</p>
      <strong className="text-xl">Total {money(d.total)}</strong>
    </section>
    <p>Estimated schedule impact · {d.delay} days</p>
    {(Object.keys(labels) as (keyof typeof labels)[]).map(k=><section key={k}><h2 className="font-semibold">{labels[k]}</h2><p className="whitespace-pre-wrap">{d.details[k]}</p></section>)}
    <h2 className="text-xl font-semibold">Responses</h2>
    {responses.map(r=><section key={r.sequence}><strong>{r.action} · {r.created_at}</strong><p>{r.message}</p></section>)}
    {error&&<p role="alert">{error}</p>}
    {!closed&&<form className="grid gap-4" onSubmit={e=>{e.preventDefault();void submit(e.currentTarget);}}>
      <label>Response<select className="block w-full rounded border p-2" value={action} onChange={e=>setAction(e.target.value as keyof typeof actions)}>
        {Object.entries(actions).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Message<Textarea name="message" maxLength={1500} required={!final}/></label>
      {final&&<label key={action}><input type="checkbox" name="confirm" required/> I confirm my decision to {action==="approved"?"approve":"decline"} version {d.version} for {money(d.total)}. This decision is final.</label>}
      <Button disabled={busy}>{actions[action]}</Button>
    </form>}
  </main>;
}
