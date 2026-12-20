"use client";
import {useEffect,useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import type {preview,Query} from "./preview";

type Mode="example"|"request";
type ResponseData=Query & {mode:Mode;baseline?:string;result:ReturnType<typeof preview>;
  clauses:{id:string;category:string;text:string;filename:string;anchor:string}[]};

function EvidenceList({title,items}:{title:string;items:ReturnType<typeof preview>["supportsExcess"]}){
  return <details>
    <summary>{title} ({items.length})</summary>
    <ul>{items.map(item=><li key={item.id}>
      <strong>{item.source} · {item.anchor}</strong> {item.text}
      <small className="block">Effective {item.effective.slice(0,10)} · Recorded {item.recorded.slice(0,10)}</small>
    </li>)}</ul>
  </details>;
}

export function EntitlementPanel({query,change}:{query:string;change:string}){
  const today=new Date().toISOString().slice(0,10);
  const [mode,setMode]=useState<Mode>("request");
  const [effective,setEffective]=useState(today);
  const [known,setKnown]=useState(today);
  const [demand,setDemand]=useState("1");
  const [data,setData]=useState<ResponseData>();
  const [error,setError]=useState(false);
  const [busy,setBusy]=useState(false);
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  function reset(){
    pending.current?.abort();setBusy(false);setError(false);setData(undefined);
  }
  async function calculate(){
    reset();
    const controller=new AbortController();
    pending.current=controller;
    setBusy(true);
    try{
      const response=await fetch("/api/entitlements/preview"+query+"&change="+encodeURIComponent(change),{
        method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",signal:controller.signal,
        body:JSON.stringify({mode,effective:effective+"T23:59:59.999Z",known:known+"T23:59:59.999Z",demand:Number(demand)}),
      });
      if(!response.ok)throw Error();
      const next:ResponseData=await response.json();
      if(!controller.signal.aborted)setData(next);
    }catch{if(!controller.signal.aborted)setError(true);}
    finally{if(!controller.signal.aborted)setBusy(false);}
  }
  const result=data?.result;
  return <details className="my-3 rounded-lg border p-3 text-sm" onToggle={e=>{if(!e.currentTarget.open)reset();}}>
    <summary className="cursor-pointer font-semibold">Revision round preview</summary>
    <div className="mt-3 grid min-w-0 gap-3">
      <p>Read only. No rounds are reserved. Excess requires human review and never authorizes a charge.</p>
      <label>Evidence set
        <select value={mode} onChange={e=>{
          reset();
          const sample=e.target.value==="example";
          setMode(sample?"example":"request");
          setDemand(sample?"4":"1");
          setEffective(sample?"2026-03-05":today);setKnown(sample?"2026-03-05":today);
        }}>
          <option value="request">This request</option>
          <option value="example">Fictional March example</option>
        </select>
      </label>
      {mode==="example"&&<p>Fictional only. Five rounds, four used, one held. Compare March 5 with knowledge on March 10. The hold ends March 11.</p>}
      <p>Count revision batches only. Review defect fixes separately against the warranty.</p>
      <label>Additional revision rounds
        <input type="number" min="1" step="1" value={demand} onChange={e=>{reset();setDemand(e.target.value);}}/>
      </label>
      <label>Effective through (UTC)
        <input type="date" value={effective} onChange={e=>{reset();setEffective(e.target.value);}}/>
      </label>
      <label>Known through (UTC)
        <input type="date" value={known} onChange={e=>{reset();setKnown(e.target.value);}}/>
      </label>
      <Button type="button" variant="outline" onClick={calculate}
        disabled={busy||!effective||!known||!Number.isSafeInteger(Number(demand))||Number(demand)<1}>
        {busy?"Checking…":"Preview rounds"}
      </Button>
      {error&&<p role="alert">Preview unavailable. Refresh access or continue manual review.</p>}
      {result&&<div className="space-y-2 [overflow-wrap:anywhere]">
        {result.status==="unknown"?<p role="status">Unknown · {result.reason} {result.conflicts.join(" ")}</p>:<>
          <p role="status"><strong>Fictional · {result.covered} covered · {result.excess} excess</strong></p>
          <p>{result.rule}</p>
          <p>{result.allowance} allowed · {result.consumed} used · {result.reserved} held · {result.balance} available · {result.deficit} prior deficit</p>
          <EvidenceList title="Evidence for a limit" items={result.supportsExcess}/>
          <EvidenceList title="Evidence against extra work" items={result.challengesExcess}/>
        </>}
        {data?.baseline&&<small>Pinned version · {data.baseline}</small>}
        {data?.clauses.map(c=><details key={c.id}>
          <summary>{c.category==="Warranty"?"Separate warranty review":c.category} · {c.filename} · {c.anchor}</summary>
          <p>{c.text}</p>
        </details>)}
      </div>}
    </div>
  </details>;
}
