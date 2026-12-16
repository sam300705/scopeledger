"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";

export function SessionControls(){
  const [info,setInfo]=useState<{expires:number;others:number}>();
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  async function refresh(revoke=false){
    setBusy(true);
    setStatus("");
    try {
      if(revoke){
        const response=await fetch("/api/auth/sessions",{method:"DELETE"});
        if(!response.ok)throw Error();
      }
      const response=await fetch("/api/auth/sessions",{cache:"no-store"});
      if(!response.ok)throw Error();
      setInfo(await response.json());
      if(revoke)setStatus("Other sessions signed out.");
    }catch{
      setInfo(undefined);
      setStatus("Could not verify sessions. Refresh or sign in again.");
    }finally{setBusy(false);}
  }
  return <details className="mx-3 mb-3 rounded-md border p-3 text-sm"
    onToggle={event=>{if(event.currentTarget.open)void refresh();}}>
    <summary className="cursor-pointer">Account sessions</summary>
    {info&&<>
      <p className="my-2">This session expires {new Date(info.expires).toLocaleString()}.</p>
      <p>Other active sessions · {info.others}</p>
      {info.others>0&&<Button variant="outline" size="sm" disabled={busy}
        onClick={()=>void refresh(true)}>Sign out other sessions</Button>}
    </>}
    <p role="status">{busy?"Checking sessions…":status}</p>
  </details>;
}
