"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";
import {Executive} from "./executive";
import type {Portfolio} from "./portfolio";

export function PortfolioDialog({workspace}:{workspace:string}){
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline" className="mb-5">Commercial report</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader><DialogTitle>Commercial report</DialogTitle>
        <DialogDescription>All projects, including archived work. Ledger dates use the organization’s time zone.</DialogDescription>
      </DialogHeader>
      <Report key={workspace} workspace={workspace}/>
    </DialogContent>
  </Dialog>;
}

function Report({workspace}:{workspace:string}){
  const [date,setDate]=useState("");
  const [client,setClient]=useState("");
  const [project,setProject]=useState("");
  const [result,setResult]=useState<{date:string;data?:Portfolio & {demo:boolean}}>();
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({workspace});
    if(date)params.set("through",date);
    fetch("/api/portfolio?"+params,{signal:controller.signal,cache:"no-store"})
      .then(async response=>{
        if(!response.ok)throw Error();
        const data=await response.json() as Portfolio & {demo:boolean};
        if(!controller.signal.aborted)setResult({date,data});
      }).catch(()=>{if(!controller.signal.aborted)setResult({date});});
    return ()=>controller.abort();
  },[workspace,date]);
  if(result?.date!==date)return <p role="status">Calculating balances…</p>;
  const data=result.data;
  if(!data)return <p role="alert">Unable to reconcile this ledger. Reopen the report to retry.</p>;
  const clients=new Map(data.projects.map(p=>[p.clientId,p.client]));
  const options=data.projects.filter(p=>!client||p.clientId===client);
  const scope=options.filter(p=>!project||p.id===project);
  const totals={...data.totals};
  for(const key of Object.keys(totals) as (keyof typeof totals)[]){
    if(totals[key]!==null)totals[key]=scope.reduce((sum,p)=>sum+(p.totals[key]??0),0);
  }
  const format=new Intl.NumberFormat("en",{style:"currency",currency:data.currency});
  const metric=(label:string,value:number)=><div className="rounded-lg bg-muted p-3">
    <dt className="text-sm">{label}</dt><dd className="font-semibold tabular-nums">{format.format(value/100)}</dd>
  </div>;
  const recent=scope.flatMap(p=>p.activity.map(a=>({...a,project:p.name})))
    .sort((a,b)=>b.at.localeCompare(a.at)).slice(0,8);
  const overdue=scope.flatMap(p=>p.overdueInvoices.map(i=>({...i,project:p.name})));
  const impacts=scope.flatMap(p=>p.impacts.map(c=>({...c,project:p.name,due:p.due_date})));
  return <section className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
    {data.demo&&<p className="rounded-lg bg-muted p-3 text-sm">Fictional sample workspace · Demonstration figures only</p>}
    <label className="block">Report client<select className="block h-9 w-full rounded-md border px-2" value={client}
      onChange={e=>{setClient(e.target.value);setProject("");}}>
      <option value="">All clients</option>
      {[...clients].map(([id,name])=><option key={id} value={id}>{name}</option>)}
    </select></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Report project<select className="block h-9 w-full rounded-md border px-2" value={project} onChange={e=>setProject(e.target.value)}>
        <option value="">All projects</option>
        {options.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      <form className="flex items-end gap-2" onSubmit={e=>{e.preventDefault();setDate(String(new FormData(e.currentTarget).get("through")));}}>
        <label className="min-w-0 flex-1">Ledger through<Input name="through" type="date" required max={data.today} defaultValue={data.date}/></label>
        <Button type="submit">Apply</Button>
      </form>
    </div>
    <h3 className="font-semibold">Ledger through {data.date} · {data.currency}</h3>
    <dl className="grid grid-cols-2 gap-2 md:grid-cols-5">
      {metric("Invoiced",totals.invoiced)}{metric("Credits",totals.credited)}
      {metric("Net received",totals.received)}{metric("Outstanding",totals.outstanding)}{metric("Of which overdue",totals.overdue)}
    </dl>
    {totals.invoiced>0&&<div className="space-y-1 text-xs">
      <div className="flex h-3 overflow-hidden rounded" aria-hidden="true">
        <span className="bg-emerald-700" style={{width:100*totals.received/totals.invoiced+"%"}}/>
        <span className="bg-slate-500" style={{width:100*totals.credited/totals.invoiced+"%"}}/>
        <span className="bg-amber-500" style={{width:100*totals.outstanding/totals.invoiced+"%"}}/>
      </div>
      <p>Invoice breakdown from left to right · Net received, credits, outstanding</p>
    </div>}
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">Overdue invoices · {overdue.length}</summary>
      {!overdue.length&&<p>No overdue balances.</p>}
      {overdue.map(i=><p key={i.id} className="border-t py-2">{i.project} · {i.title} · {format.format(i.outstanding/100)}</p>)}
    </details>
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">Recent ledger activity through {data.date}</summary>
      {!recent.length&&<p>No entries by this date.</p>}
      {recent.map(a=><p key={a.id} className="border-t py-2">{a.day} · {a.kind} · {a.project} · {a.title}</p>)}
    </details>
    <Executive projects={scope} format={format} today={data.today}/>
    <h3 className="font-semibold">Current project values</h3>
    <dl className="grid grid-cols-2 gap-2 md:grid-cols-5">
      {metric("Project budget",totals.budget)}{metric("Pending",totals.pending)}
      {metric("Approved",totals.approved)}{metric("Of which delivered",totals.delivered)}
      {totals.uninvoiced!==null&&metric("Uninvoiced",totals.uninvoiced)}
    </dl>
    <h3 className="font-semibold">Current schedule impacts</h3>
    <p className="text-sm">Work may overlap. Review each estimate before revising delivery dates.</p>
    {!impacts.length&&<p>No open requests with estimated delays.</p>}
    <ul className="divide-y">{impacts.map(c=><li key={c.id} className="py-2">
      <strong>{c.title} · {c.delay_days} {c.delay_days===1?"day":"days"}</strong>
      <p>{c.project} · {c.status} · Project due {c.due}</p>
    </li>)}</ul>
  </section>;
}
