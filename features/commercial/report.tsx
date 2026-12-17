"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";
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
  const [project,setProject]=useState("");
  const [result,setResult]=useState<{date:string;data?:Portfolio}>();
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({workspace});
    if(date)params.set("through",date);
    fetch("/api/portfolio?"+params,{signal:controller.signal,cache:"no-store"})
      .then(async response=>{
        if(!response.ok)throw Error();
        const data=await response.json() as Portfolio;
        if(!controller.signal.aborted)setResult({date,data});
      }).catch(()=>{if(!controller.signal.aborted)setResult({date});});
    return ()=>controller.abort();
  },[workspace,date]);
  if(result?.date!==date)return <p role="status">Calculating balances…</p>;
  const data=result.data;
  if(!data)return <p role="alert">Unable to reconcile this ledger. Reopen the report to retry.</p>;
  const selected=data.projects.find(p=>p.id===project);
  const totals=selected?.totals??data.totals;
  const format=new Intl.NumberFormat("en",{style:"currency",currency:data.currency});
  const metric=(label:string,value:number)=><div className="rounded-lg bg-muted p-3">
    <dt className="text-sm">{label}</dt><dd className="font-semibold tabular-nums">{format.format(value/100)}</dd>
  </div>;
  const impacts=(selected?[selected]:data.projects).flatMap(p=>p.impacts.map(c=>({...c,project:p.name,due:p.due_date})));
  return <section className="min-w-0 space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Report project<select className="block h-9 w-full rounded-md border px-2" value={selected?.id??""} onChange={e=>setProject(e.target.value)}>
        <option value="">All projects</option>
        {data.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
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
