"use client";

import {Retention} from "./retention";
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
    <Retention key={w.id} workspace={w.id}/>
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
  const [message,setMessage]=useState("");
  const [closing,setClosing]=useState(false);
  async function close(row:Summary,form:HTMLFormElement){
    if(closing||busy)return;
    setClosing(true);setMessage("");
    try{
      const response=await fetch("/api/settings",{method:"DELETE",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:row.id,version:row.settings_version,...Object.fromEntries(new FormData(form))})});
      if(!response.ok)throw Error((await response.json() as {error:string}).error);
      setMessage("Organization closed. Audit records retained.");
      await load();
    }catch(e){setMessage(e instanceof Error?e.message:"Refresh the archive and try again.");}
    finally{setClosing(false);}
  }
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
        <Button size="sm" variant="outline" disabled={busy||closing} onClick={()=>void update(row,"restore")}>Restore</Button>
        <details className="my-2">
          <summary>Close empty organization</summary>
          <p>This is permanent. Only archived organizations without projects, clients or members can close. Audit records remain.</p>
          <form className="grid gap-2" onSubmit={event=>{event.preventDefault();void close(row,event.currentTarget);}}>
            <label>Organization name<input required className="w-full rounded border p-1" name="name"/></label>
            <label>Type DELETE<input required className="w-full rounded border p-1" name="confirm" pattern="DELETE"/></label>
            <Button size="sm" variant="destructive" disabled={busy||closing}>Close permanently</Button>
          </form>
        </details>
      </div>)}
    {message&&<p role="status">{message}</p>}
    {error&&<p role="alert">{error}</p>}
  </details>;
}
