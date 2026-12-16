"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";
import type {Workspace} from "@/lib/domain";

type Summary=Pick<Workspace,"id"|"name"|"settings_version">;
type Props={onChange:(id?:string)=>void};

function useSettings(onChange:Props["onChange"]){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function update(w:Summary,action:string,fields={}){
    setBusy(true);
    setError("");
    try{
      const res=await fetch("/api/settings",{method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action,id:w.id,version:w.settings_version,...fields})});
      if(!res.ok)throw Error((await res.json() as {error:string}).error);
      onChange(action==="archive"?undefined:w.id);
    }catch(e){setError(e instanceof Error?e.message:"Could not save settings.");}
    finally{setBusy(false);}
  }
  return {busy,error,update};
}

export function OrganizationSettings({workspace:w,locked,onChange}:Props&{workspace:Workspace;locked:boolean}){
  const {busy,error,update}=useSettings(onChange);
  return <details className="panel mb-4 p-5">
    <summary className="cursor-pointer font-semibold">Organization settings</summary>
    <form className="my-4 grid gap-4 sm:grid-cols-2 [&_input]:block [&_input]:w-full [&_input]:rounded-md [&_input]:border [&_input]:p-2"
      onSubmit={event=>{
        event.preventDefault();
        const fields=Object.fromEntries(new FormData(event.currentTarget));
        void update(w,"edit",{...fields,currency:fields.currency??w.currency});
      }}>
      <label>Organization name<input name="name" required maxLength={160} defaultValue={w.name}/></label>
      <label>Time zone<input name="timezone" required list="zones" defaultValue={w.timezone}/>
        <datalist id="zones">{["UTC",...Intl.supportedValuesOf("timeZone")].map(zone=><option key={zone}>{zone}</option>)}</datalist>
      </label>
      <label>Logo initials<input name="monogram" maxLength={4} defaultValue={w.monogram}/></label>
      <label>Brand color<input name="brand" className="h-10" type="color" defaultValue={w.brand}/></label>
      <label>Currency <select name="currency" disabled={locked} defaultValue={w.currency}>
        {["INR","USD","GBP","EUR"].map(code=><option key={code}>{code}</option>)}
      </select>{locked&&<small className="block">Locked after the first project.</small>}</label>
      <Button disabled={busy}>Save organization settings</Button>
    </form>
    <Button variant="outline" disabled={busy} onClick={()=>{
      if(window.confirm("Archive "+w.name+"? Members will lose access until restored. Pending invitations will be cancelled."))void update(w,"archive");
    }}>Archive organization</Button>
    {error&&<p role="alert">{error}</p>}
  </details>;
}

export function Archives({onChange}:Props){
  const {busy,error,update}=useSettings(onChange);
  const [rows,setRows]=useState<Summary[]>();
  const [failed,setFailed]=useState(false);
  async function load(){
    setFailed(false);
    setRows(undefined);
    try{
      const res=await fetch("/api/settings",{cache:"no-store"});
      if(!res.ok)throw Error();
      setRows(await res.json());
    }catch{setFailed(true);}
  }
  return <details className="m-3 text-sm" onToggle={e=>{if(e.currentTarget.open)void load();}}>
    <summary className="cursor-pointer">Archived organizations</summary>
    {failed?"Could not load archives.":!rows?"Loading…":!rows.length?"No archived organizations.":rows.map(row=>
      <div key={row.id} className="my-2 break-words">{row.name}
        <Button size="sm" variant="outline" disabled={busy} onClick={()=>void update(row,"restore")}>Restore</Button>
      </div>)}
    {error&&<p role="alert">{error}</p>}
  </details>;
}
