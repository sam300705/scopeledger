"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";

type Invite = {
  id:string;
  name?:string;
  email?:string;
  role:string;
  expires_at:number;
  demo?:number;
};

export function Invitations({workspace,onChange}:{workspace?:string;onChange:(id?:string)=>void}) {
  const [items,setItems]=useState<Invite[]>([]);
  const [failed,setFailed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const query=workspace?"?workspace="+encodeURIComponent(workspace):"";
    fetch("/api/invitations"+query,{cache:"no-store",signal:controller.signal})
      .then(async response=>{
        if(!response.ok) throw new Error();
        const result=await response.json() as Invite[];
        if(!controller.signal.aborted) setItems(result);
      })
      .catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[workspace,retry]);

  async function decide(id:string,action:string) {
    setBusy(true);
    try {
      const response=await fetch("/api/invitations",{
        method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action}),
      });
      if(!response.ok) throw new Error();
      const result=await response.json() as {workspace?:string};
      onChange(result.workspace);
    } catch {setFailed(true);}
    finally {setBusy(false);}
  }

  if(failed) return <div role="alert" className="notice">
    Could not update invitations. Refresh to check the current list.
    <Button variant="outline" onClick={()=>{setFailed(false);setItems([]);setRetry(v=>v+1);}}>Refresh invitations</Button>
  </div>;
  if(!items.length) return null;
  return <section className="panel mb-4 p-5" aria-label="Invitations">
    <h2 className="font-semibold">{workspace?"Pending invitations":"Organization invitations"}</h2>
    {items.map(item=><div key={item.id} className="flex flex-wrap items-center gap-3 border-t py-3">
      <div className="min-w-0 flex-1 break-words">
        <strong>{item.email??item.name}{item.demo?" · Sample":""}</strong>
        <p className="text-sm">{item.role} · Expires {new Date(item.expires_at).toLocaleString()}</p>
      </div>
      {workspace?<Button disabled={busy} variant="outline" onClick={()=>decide(item.id,"revoke")}>Revoke</Button>:<>
        <Button disabled={busy} variant="outline" onClick={()=>decide(item.id,"decline")}>Decline</Button>
        <Button disabled={busy} onClick={()=>decide(item.id,"accept")}>Accept invitation</Button>
      </>}
    </div>)}
  </section>;
}
