"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";
import type {Change} from "@/lib/domain";
import type {Posting,reconcile} from "./ledger";
import {parseMoney} from "./pricing";

type Data={summary:ReturnType<typeof reconcile>;rows:Posting[]};
export function InvoicePanel({workspace,change}:{workspace:string;change:Change}){
  const path="/api/ledger?"+new URLSearchParams({workspace,project:change.project_id,change:change.id});
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline">Invoice ledger</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader><DialogTitle>Invoice ledger</DialogTitle>
        <DialogDescription>Record transactions for {change.title}. Entries do not transfer funds or send invoices.</DialogDescription>
      </DialogHeader>
      <Ledger key={path} path={path}/>
    </DialogContent>
  </Dialog>;
}

async function read(path:string,signal?:AbortSignal):Promise<Data>{
  const response=await fetch(path,{signal,cache:"no-store"});
  if(!response.ok)throw Error("Could not load invoice history. Reopen to retry.");
  return response.json();
}

function Ledger({path}:{path:string}){
  const [data,setData]=useState<Data>();
  const [kind,setKind]=useState("payment");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    read(path,controller.signal).then(setData).catch(e=>{if(!controller.signal.aborted)setError(e.message);});
    return ()=>controller.abort();
  },[path]);
  if(!data)return <p role="status">{error||"Loading ledger…"}</p>;
  const {summary:s,rows}=data;
  const money=(amount:number)=>new Intl.NumberFormat("en",{style:"currency",currency:s.currency}).format(amount/100);
  const action=s.invoice?kind:"issue";
  async function submit(form:HTMLFormElement){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const fields=Object.fromEntries(new FormData(form));
      const entry={...fields,kind:action,
        amount:fields.amount?parseMoney(String(fields.amount)):undefined,
        target:fields.target?Number(fields.target):undefined};
      const response=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({sequence:s.sequence,entry})});
      if(!response.ok)throw Error((await response.json() as {error?:string}).error||"Entry declined.");
      setData(await read(path));setKind("payment");
    }catch(e){setError((e instanceof Error?e.message:"Check the entry.")+" Reopen the ledger to verify before retrying.");}
    finally{setBusy(false);}
  }
  return <div className="min-w-0 space-y-5">
    <p>Approved {money(s.approved)} · {s.invoice?"Invoice #"+s.invoice+" due "+s.due:"No active invoice"}
      {s.overdue&&<strong className="text-destructive"> · Overdue</strong>}</p>
    <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted p-4 md:grid-cols-4">
      {Object.entries({Invoiced:s.invoiced,Credits:s.credited,"Net received":s.received,Outstanding:s.outstanding}).map(([label,value])=>
        <div key={label}><dt className="text-sm">{label}</dt><dd className="font-semibold tabular-nums">{money(value)}</dd></div>)}
    </dl>
    {s.approved>0?<form key={s.sequence} onSubmit={e=>{e.preventDefault();void submit(e.currentTarget);}}>
      <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
        {s.invoice?<label>Transaction
          <select className="block h-9 w-full rounded-md border px-2" value={kind} onChange={e=>setKind(e.target.value)}>
            <option value="payment">Payment</option><option value="refund">Refund</option>
            <option value="credit">Credit note</option><option value="reverse" disabled={!s.reversible.length}>Reverse entry</option>
            <option value="cancel" disabled={!!s.received}>Cancel invoice</option>
          </select></label>:<label>Invoice due date<Input name="due" type="date" required/></label>}
        {["payment","credit","refund"].includes(action)&&<label>Amount ({s.currency})<Input name="amount" inputMode="decimal" required/></label>}
        {action==="reverse"&&<label>Original entry<select className="block h-9 w-full rounded-md border" name="target" required>
          {s.reversible.map(n=><option key={n} value={n}>#{n} · {rows[n-1].entry.kind}</option>)}</select></label>}
        <label>Reference or reason<Input name="reason" required maxLength={300}/></label>
        <Button className="self-end" type="submit">{busy?"Recording…":action==="issue"?"Record invoice":action==="reverse"?"Reverse entry":action==="cancel"?"Cancel invoice":"Record "+action}</Button>
      </fieldset>
    </form>:<p>No charge for this request.</p>}
    {error&&<p role="alert">{error}</p>}
    <h3 className="font-semibold">Transaction history</h3>
    <ol className="divide-y">{[...rows].reverse().map(({entry:e,sequence,created_at,actor})=>
      <li key={sequence} className="break-words py-3">
        <strong>#{sequence} · {e.kind} {"amount" in e?money(e.amount):e.kind==="issue"?money(s.approved)+" due "+e.due:e.kind==="reverse"?"#"+e.target:""}</strong>
        <p>{e.reason}</p><small>{actor} · {new Date(created_at).toLocaleString()}</small>
      </li>)}</ol>
  </div>;
}
