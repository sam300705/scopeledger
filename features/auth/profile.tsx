"use client";

import {Privacy} from "./privacy";
import {useState} from "react";
import {Button} from "@/components/ui/button";

type Profile={accountId:string;name:string;email:string;pending:{id:string;requested_at:string}|null};

export function ProfileSettings({onChange}:{onChange:()=>void}){
  const [profile,setProfile]=useState<Profile>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function send(payload?:Record<string,string>){
    setBusy(true);
    setMessage("");
    try{
      const response=await fetch("/api/auth/account",payload?{
        method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)
      }:{cache:"no-store"});
      const result=await response.json() as Profile & {error?:string};
      if(!response.ok)throw Error(result.error);
      setProfile(result);
      if(payload?.action==="name")onChange();
      if(payload)setMessage("Saved.");
    }catch(error){setMessage(error instanceof Error?error.message:"Refresh your profile.");}
    finally{setBusy(false);}
  }
  return <details className="m-3 break-words text-sm" onToggle={e=>{if(e.currentTarget.open&&!busy)void send();}}>
    <summary className="cursor-pointer">Account settings</summary>
    {profile&&<>
      <p className="my-2">{profile.email}</p>
      <a href="/portal" className="underline">Assigned proposals</a>
      <p className="my-2 break-all">Proposal account ID <code>{profile.accountId}</code></p>
      <form onSubmit={e=>{
        e.preventDefault();
        void send({action:"name",name:String(new FormData(e.currentTarget).get("name"))});
      }}>
        <label>Display name<input className="my-2 w-full rounded border p-2" name="name" required maxLength={100} defaultValue={profile.name}/></label>
        <Button size="sm" disabled={busy}>Save name</Button>
      </form>
      <div className="my-3"><Privacy pending={profile.pending?.id}/></div><p className="my-3">Your account stays active while deletion is pending. Confirm closure in Data and privacy.</p>
      {profile.pending?<><p>Requested {new Date(profile.pending.requested_at).toLocaleDateString()}</p>
        <Button disabled={busy} variant="outline" size="sm" onClick={()=>void send({action:"cancel",id:profile.pending!.id})}>Cancel deletion request</Button></>:
        <Button disabled={busy} variant="outline" size="sm" onClick={()=>{
          const email=window.prompt("Type your verified email to request account deletion.");
          if(email)void send({action:"request",email});
        }}>Request deletion</Button>}
    </>}
    <p role="status">{busy?"Updating…":message}</p>
  </details>;
}
