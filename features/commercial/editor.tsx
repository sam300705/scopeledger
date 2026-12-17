"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";
import type {Change} from "@/lib/domain";
import {calculate,estimateInput,parseMoney,scenarios,type Estimate,type EstimateInput,type Totals} from "./pricing";

type Data={currency:string;budget:number;editable:boolean;entry:Estimate|null;
  history:{id:string;sequence:number;scenario:string;total:number}[]};
type Props={change:Change;workspace:string};

export function EstimatePanel(props:Props){
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline">Commercial estimate</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader>
        <DialogTitle>Estimate · {props.change.title}</DialogTitle>
        <DialogDescription>Internal pricing workspace. Saving a version does not issue a proposal or approve work.</DialogDescription>
      </DialogHeader>
      <Workbench {...props}/>
    </DialogContent>
  </Dialog>;
}

const decimal=(value:number)=>(value/100).toFixed(2);
function draft(input:EstimateInput){
  return {...input,taxBps:decimal(input.taxBps),discountBps:decimal(input.discountBps),absorbed:decimal(input.absorbed),
    lines:input.lines.map(row=>({...row,price:decimal(row.price),costRate:decimal(row.costRate),expenses:decimal(row.expenses)}))};
}
type Draft=ReturnType<typeof draft>;
const select="mt-1 block w-full rounded-md border bg-background p-2";
function quote(current:Draft,budget:number){
  try{
    const input=estimateInput.parse({...current,
      taxBps:parseMoney(current.taxBps),discountBps:parseMoney(current.discountBps),
      absorbed:current.scenario==="Goodwill"?0:parseMoney(current.absorbed),
      lines:current.lines.map(row=>({...row,price:parseMoney(row.price),costRate:parseMoney(row.costRate),expenses:parseMoney(row.expenses)}))});
    return {input,totals:calculate(input,budget)};
  }catch{return null;}
}

function Workbench({change,workspace}:Props){
  const path="/api/estimates?"+new URLSearchParams({workspace,project:change.project_id,change:change.id});
  const [data,setData]=useState<Data>();
  const [current,setCurrent]=useState<Draft>();
  const [selection,setSelection]=useState({id:""});
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    fetch(path+(selection.id?"&id="+encodeURIComponent(selection.id):""),{cache:"no-store",signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw Error();
        const value=await response.json() as Data;
        if(controller.signal.aborted)return;
        setData(value);
        setCurrent(draft(value.entry?.snapshot.input??{
          scenario:"Standard",discountBps:0,taxBps:0,absorbed:0,delayDays:change.delay_days,schedule:"",
          lines:[{description:change.title,pricing:"hourly",minutes:change.minutes,price:change.rate,costRate:0,expenses:0}],
        }));
      }).catch(()=>{if(!controller.signal.aborted)setError("Could not load estimates. Refresh to retry.");})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[path,selection,change]);
  function selectVersion(id:string){
    setError("");setNotice("");setBusy(true);setSelection({id});
  }
  const refresh=<Button type="button" variant="outline" disabled={busy} onClick={()=>selectVersion("")}>Refresh estimates</Button>;
  if(!current||!data)return error?<div role="alert">{error} {refresh}</div>:<p role="status">Loading estimates…</p>;
  const formatter=new Intl.NumberFormat("en",{style:"currency",currency:data.currency,currencyDisplay:"code"});
  const money=(value:number)=>formatter.format(value/100);
  const preview=quote(current,data.budget);
  const update=(fields:Partial<Draft>)=>{setCurrent({...current,...fields});setNotice("");};
  const line=(index:number,fields:Partial<Draft["lines"][number]>)=>update({lines:current.lines.map((row,i)=>i===index?{...row,...fields}:row)});
  const sequence=data.history[0]?.sequence??0;
  async function save(){
    if(!preview||busy)return;
    setBusy(true);setNotice("");setError("");
    try{
      const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sequence,input:preview.input})});
      const result=await res.json() as {error?:string;id:string;sequence:number};
      if(!res.ok)throw Error(result.error);
      setNotice("Saved estimate version "+result.sequence);
      setSelection({id:result.id});
    }catch(e){setError(e instanceof Error?e.message:"Unable to save estimate.");setBusy(false);}
  }
  return <form className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]" onSubmit={e=>{e.preventDefault();void save();}}>
    <div className="min-w-0 space-y-4">
      {data.entry&&<label className="block">Estimate history
        <select className={select} disabled={busy} value={data.entry.id} onChange={e=>selectVersion(e.target.value)}>
          {data.history.map(row=><option key={row.id} value={row.id}>v{row.sequence} · {row.scenario} · {money(row.total)}</option>)}
        </select>
      </label>}
      {data.entry&&<p className="text-sm">Saved {new Date(data.entry.created_at).toLocaleString()} · {data.entry.review_id?"Linked to human review":"No confirmed review linked"}</p>}
      <fieldset className="grid min-w-0 gap-4 text-sm" disabled={busy||!data.editable}>
        <label>Scenario<select className={select} value={current.scenario} onChange={e=>update({scenario:e.target.value as Draft["scenario"]})}>
          {scenarios.map(s=><option key={s}>{s}</option>)}
        </select></label>
        {current.lines.map((row,i)=><fieldset key={i} className="grid min-w-0 gap-3 rounded-lg border p-4 sm:grid-cols-2">
          <legend className="px-2 font-semibold">Line {i+1}</legend>
          <label className="sm:col-span-2">Deliverable<Input required maxLength={400} value={row.description} onChange={e=>line(i,{description:e.target.value})}/></label>
          <label>Pricing<select className={select} value={row.pricing} onChange={e=>line(i,{pricing:e.target.value as "hourly"|"fixed"})}>
            <option value="hourly">Hourly</option><option value="fixed">Fixed price</option></select></label>
          <label>Effort in minutes<Input type="number" min={row.pricing==="fixed"?0:1} max={600000} required value={row.minutes} onChange={e=>line(i,{minutes:Number(e.target.value)})}/></label>
          <label>{row.pricing==="fixed"?"Fixed fee":"Hourly price"}<Input required inputMode="decimal" value={row.price} onChange={e=>line(i,{price:e.target.value})}/></label>
          <label>Internal hourly cost<Input required inputMode="decimal" value={row.costRate} onChange={e=>line(i,{costRate:e.target.value})}/></label>
          <label>External expenses<Input required inputMode="decimal" value={row.expenses} onChange={e=>line(i,{expenses:e.target.value})}/></label>
          <div className="flex items-end justify-between gap-2"><strong>{preview&&money(preview.totals.lines[i].gross)}</strong>
            {current.lines.length>1&&<Button type="button" variant="outline" onClick={()=>update({lines:current.lines.filter((_,j)=>i!==j)})}>Remove line</Button>}
          </div>
        </fieldset>)}
        <Button type="button" disabled={current.lines.length>=24} variant="outline" onClick={()=>update({lines:[...current.lines,
          {description:"",pricing:"fixed",minutes:0,price:"0.00",costRate:"0.00",expenses:"0.00"}]})}>Add line</Button>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Discount (%)<Input inputMode="decimal" value={current.discountBps} onChange={e=>update({discountBps:e.target.value})}/></label>
          <label>Tax (%)<Input inputMode="decimal" value={current.taxBps} onChange={e=>update({taxBps:e.target.value})}/></label>
          <label>Absorbed work<Input inputMode="decimal" disabled={current.scenario==="Goodwill"} value={current.scenario==="Goodwill"?"Full balance":current.absorbed} onChange={e=>update({absorbed:e.target.value})}/></label>
          <label>Schedule impact (days)<Input type="number" required min={0} max={3650} value={current.delayDays} onChange={e=>update({delayDays:Number(e.target.value)})}/></label>
        </div>
        <label>Delivery assumptions<textarea className={select} maxLength={600} value={current.schedule} onChange={e=>update({schedule:e.target.value})}/></label>
      </fieldset>
    </div>
    <aside className="min-w-0 space-y-3 rounded-lg border bg-muted/30 p-4 text-sm lg:sticky lg:top-0">
      <h3 className="font-semibold">Estimate preview · {data.currency}</h3>
      {preview?<Summary totals={preview.totals} money={money}/>:<p role="alert">Check descriptions, effort and amounts. Percentages must be 0–100. Absorbed work cannot exceed the discounted price.</p>}
      {data.editable?<Button className="w-full" type="submit" disabled={!preview||busy}>Save estimate version</Button>:<p>History only. This request is closed or archived.</p>}
      {notice&&<p role="status">{notice}</p>}
      {error&&<div role="alert">{error} {refresh}</div>}
    </aside>
  </form>;
}

function Summary({totals:t,money}:{totals:Totals;money:(n:number)=>string}){
  const rows=[
    ["Line subtotal",t.gross],["Discount",t.discount],["Absorbed",t.absorbed],["Net quote",t.net],["Tax",t.tax],
    ["Client total",t.total],["Labor cost",t.labor],["Expenses",t.expenses],["Estimated profit",t.profit],
    ["Unquoted value",t.unquoted],["Original budget",t.budget],["Budget plus this quote",t.revised],
  ] as const;
  return <>
    <p>{Math.floor(t.minutes/60)}h {t.minutes%60}m estimated work</p>
    <dl className="space-y-2">{rows.map(([label,value])=><div key={label} className={"flex flex-wrap justify-between gap-1 "+(label==="Client total"?"border-y py-2 font-semibold":"")}>
      <dt>{label}</dt><dd className="tabular-nums">{money(value)}</dd></div>)}</dl>
    <p>Estimated margin · {t.marginBps===null?"Undefined at zero price":decimal(t.marginBps)+"%"}</p>
    <small>Budget comparison excludes tax and other changes. Verify internal costs before relying on margin.</small>
  </>;
}
