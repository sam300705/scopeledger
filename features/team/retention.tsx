"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

type Policy={days:number;revision:number;removed:number;pending:number;holds:number};

export function Retention({workspace}:{workspace:string}){
  const [policy,setPolicy]=useState<Policy>();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  async function request(days?:number){
    if(busy)return;
    if(days!==undefined&&policy&&days<policy.days&&!window.confirm("Shorten the minimum retention period for existing and future uploads?"))return;
    setBusy(true);setNotice("");
    try{
      const response=await fetch("/api/retention?workspace="+encodeURIComponent(workspace),days===undefined?
        {cache:"no-store"}:{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({days,revision:policy?.revision})});
      if(!response.ok)throw Error();
      setPolicy(await response.json() as Policy);
      if(days!==undefined)setNotice("Retention saved.");
    }catch{setPolicy(undefined);setNotice("Could not load or save retention. Refresh the policy.");}
    finally{setBusy(false);}
  }
  return <details className="mb-5 border-y py-4 text-sm" onToggle={e=>{if(e.currentTarget.open)void request();}}>
    <summary className="cursor-pointer font-semibold">Document retention</summary>
    <p className="my-2">Applies to all uploads from their original upload date. Zero allows immediate removal of unused files. No files are deleted automatically. Holds and evidence links remain protected.</p>
    {policy&&<>
      <p>{policy.holds} active holds · {policy.removed} recorded source removals · {policy.pending} pending object cleanups</p>
      <form key={policy.revision} className="my-3 flex flex-wrap items-end gap-2" onSubmit={e=>{
        e.preventDefault();void request(Number(new FormData(e.currentTarget).get("days")));
      }}>
        <label>Minimum retention in days<Input type="number" name="days" min={0} max={3650} required defaultValue={policy.days}/></label>
        <Button disabled={busy}>Save retention</Button>
      </form>
    </>}
    <Button disabled={busy} variant="outline" onClick={()=>void request()}>Refresh policy</Button>
    <p role="status">{busy?"Checking policy…":notice}</p>
  </details>;
}
