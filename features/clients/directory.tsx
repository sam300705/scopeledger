"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

type Company={id:string;company:string;projects:number};
type Contact={name:string;role:string;email:string;active:number;billing:number;decision_maker:number;can_approve:number;verified:number};
type Client={company:string;version:number;preferences:string;notes:string;contacts:Contact[];projects:{name:string}[]};

function useRecord<T>(url:string){
  const [record,setRecord]=useState<T>();
  const [failed,setFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(url,{signal:controller.signal,cache:"no-store"}).then(async res=>{
      if(!res.ok)throw Error();
      const data=await res.json() as T;
      if(!controller.signal.aborted)setRecord(data);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[url,retry]);
  function refresh(){setFailed(false);setRecord(undefined);setRetry(v=>v+1);}
  return {record,refresh,loading:failed?<Button variant="outline" onClick={refresh}>Retry loading clients</Button>:<p role="status">Loading clients…</p>};
}

export function ClientDirectory({workspace,owner}:{workspace:string;owner:boolean}){
  const url="/api/clients?workspace="+encodeURIComponent(workspace);
  const {record,loading}=useRecord<Company[]>(url);
  const [selected,setSelected]=useState("");
  const [search,setSearch]=useState("");
  if(!record)return loading;
  if(!record.length)return <p className="panel p-5">Create a project to add its client here.</p>;
  const matches=record.filter(row=>row.company.toLowerCase().includes(search.trim().toLowerCase()));
  const id=matches.find(row=>row.id===selected)?.id??matches[0]?.id;
  return <div className="grid items-start gap-5 lg:grid-cols-[16rem_1fr]">
    <section className="panel grid gap-2 p-4">
      <Input type="search" aria-label="Find a company" placeholder="Find a company" value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className="max-h-80 overflow-auto">{matches.map(row=>
        <button key={row.id} aria-pressed={id===row.id} onClick={()=>setSelected(row.id)}
          className="block w-full rounded-md p-3 text-left break-words hover:bg-slate-50 aria-pressed:bg-emerald-50">
          <strong>{row.company}</strong><small className="block">{row.projects} {row.projects===1?"project":"projects"}</small>
        </button>)}</div>
      {!matches.length&&<p>No matching companies.</p>}
    </section>
    {id&&<ClientDetails key={id} id={id} owner={owner} url={url}/>}
  </div>;
}

function ClientDetails({id,owner,url}:{id:string;owner:boolean;url:string}){
  const {record,refresh,loading}=useRecord<Client>(url+"&id="+encodeURIComponent(id));
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [editing,setEditing]=useState<string>();
  async function save(fields:Record<string,unknown>){
    if(busy||!record)return;
    setBusy(true);
    setMessage("");
    try{
      const response=await fetch(url,{method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...fields,id,version:record.version})});
      if(!response.ok)throw Error((await response.json() as {error:string}).error);
      setEditing(undefined);
      setMessage("Client saved.");
      refresh();
    }catch(e){setMessage(e instanceof Error?e.message:"Could not save client.");}
    finally{setBusy(false);}
  }
  if(!record)return loading;
  const contact=record.contacts.find(c=>c.email===editing);
  return <section className="panel min-w-0 space-y-5 break-words p-5">
    <header><h2 className="text-lg font-semibold">{record.company}</h2>
      <p className="text-sm">{record.projects.map(p=>p.name).join(" · ")}</p></header>
    <div className="flex flex-wrap items-center justify-between gap-2"><h3>Contacts</h3>
      {owner&&<Button disabled={busy} onClick={()=>setEditing("")}>Add contact</Button>}
    </div>
    {record.contacts.map(c=><div key={c.email} className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
      <div className="min-w-0"><strong>{c.name||c.email}</strong> · {c.role}
        {c.name&&<p>{c.email}</p>}
        <p className="text-sm">{[c.active?"Active":"Inactive",c.verified?"Verified":"Unverified",c.decision_maker?"Decision-maker":"",
          c.billing?"Billing":"",c.can_approve?"Approval permission":""].filter(Boolean).join(" · ")}</p></div>
      {owner&&<Button disabled={busy} variant="outline" onClick={()=>setEditing(c.email)}>Edit contact</Button>}
    </div>)}
    {owner&&editing!==undefined&&<form key={editing} className="grid gap-3 rounded-md bg-slate-50 p-4"
      onSubmit={e=>{
        e.preventDefault();
        const form=new FormData(e.currentTarget);
        void save({action:"contact",email:form.get("email"),name:form.get("name"),role:form.get("role"),
          active:form.has("active"),billing:form.has("billing"),approval:form.has("approval"),decision:form.has("decision")});
      }}>
      <label>Full name<Input name="name" required maxLength={100} defaultValue={contact?.name}/></label>
      <label>Contact email<Input name="email" type="email" required maxLength={254} readOnly={!!contact} defaultValue={contact?.email}/></label>
      <label>Contact role<Input name="role" required maxLength={80} defaultValue={contact?.role??"Contact"}/></label>
      <label><input name="active" type="checkbox" defaultChecked={!contact||!!contact.active}/> Active</label>
      <label><input name="decision" type="checkbox" defaultChecked={!!contact?.decision_maker}/> Primary decision-maker</label>
      <label><input name="billing" type="checkbox" defaultChecked={!!contact?.billing}/> Billing contact</label>
      <label><input name="approval" type="checkbox" defaultChecked={!!contact?.can_approve}/> Allow approval after verification</label>
      <p className="text-sm">Assigning billing or primary responsibility replaces the previous contact for that role. Deactivation clears permissions.</p>
      <div className="flex gap-2"><Button disabled={busy}>Save contact</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={()=>setEditing(undefined)}>Cancel</Button></div>
    </form>}
    <p role="status">{message}</p>
    <form className="grid gap-3 border-t pt-4" onSubmit={e=>{
      e.preventDefault();
      void save({action:"preferences",...Object.fromEntries(new FormData(e.currentTarget))});
    }}>
      <label>Commercial preferences<textarea name="preferences" className="block w-full rounded border p-2" maxLength={1500} defaultValue={record.preferences}/></label>
      <label>Internal notes<textarea name="notes" className="block w-full rounded border p-2" maxLength={3000} defaultValue={record.notes}/></label>
      <Button disabled={busy||editing!==undefined}>Save client details</Button>
    </form>
  </section>;
}
