"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger} from "@/components/ui/dialog";

type Inbox={
  counts:{total:number;unread:number;pending:number;failed:number};
  entries:{id:string;entity_id:string;topic:string;created_at:string;state:string;attempts:number;unread:number;
    failures:number[];preview:{subject:string;text:string;path:string}}[];
  preferences:{reminders:number;email:number};
  more:boolean;emailAvailable:boolean;
};

export function NotificationCenter({workspace}:{workspace:string}){
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline" className="mb-5 ml-2">Notifications</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader><DialogTitle>Notification center</DialogTitle>
        <DialogDescription>Workspace activity and email job status. Only owners can change delivery preferences.</DialogDescription>
      </DialogHeader>
      <InboxView key={workspace} workspace={workspace}/>
    </DialogContent>
  </Dialog>;
}

function InboxView({workspace}:{workspace:string}){
  const path="/api/notifications?workspace="+encodeURIComponent(workspace);
  const [inbox,setInbox]=useState<Inbox>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(true);
  const [page,setPage]=useState({offset:0});
  useEffect(()=>{
    const controller=new AbortController();
    fetch(path+"&offset="+page.offset,{signal:controller.signal,cache:"no-store"}).then(async res=>{
      if(!res.ok)throw Error();
      const data=await res.json() as Inbox;
      if(!controller.signal.aborted)setInbox(data);
    }).catch(()=>{if(!controller.signal.aborted)setError("Unable to load notifications.");})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[page,path]);
  function refresh(offset=page.offset){
    setError("");setBusy(true);setPage({offset});
  }
  async function update(payload:object){
    setBusy(true);setError("");
    try{
      const res=await fetch(path,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      if(!res.ok)throw Error();
      refresh();
    }catch{setError("Could not update notifications. Refresh and retry.");setBusy(false);}
  }
  return <div className="min-w-0 space-y-4">
    <Button disabled={busy} variant="outline" onClick={()=>refresh(0)}>{busy?"Loading…":"Refresh notifications"}</Button>
    {error&&<p role="alert">{error}</p>}
    {inbox&&<>
      <p role="status">{inbox.counts.unread} unread of {inbox.counts.total} · {inbox.counts.pending} pending jobs · {inbox.counts.failed} failed jobs</p>
      <form key={JSON.stringify(inbox.preferences)} className="grid gap-3 rounded-lg border p-4 text-sm" onSubmit={e=>{
        e.preventDefault();
        const values=new FormData(e.currentTarget);
        void update({action:"preferences",email:values.has("email"),reminders:values.has("reminders")});
      }}>
        <label><input type="checkbox" name="reminders" defaultChecked={!!inbox.preferences.reminders}/> Schedule review, proposal and invoice reminders</label>
        {inbox.emailAvailable?<label><input type="checkbox" name="email" defaultChecked={!!inbox.preferences.email}/> Allow transactional email to owners, invitees and proposal recipients when live delivery is configured</label>:
          <p>Email delivery is unavailable in this workspace.</p>}
        <Button disabled={busy} className="justify-self-start">Save notification preferences</Button>
      </form>
      {!inbox.entries.length&&<p>No notifications yet.</p>}
      <ul className="divide-y">{inbox.entries.map(n=><li key={n.id} className="space-y-1 py-3 text-sm [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong>{n.unread?"● ":""}{n.topic}</strong>
          <Button size="sm" variant="outline" disabled={busy} onClick={()=>void update({action:"read",id:n.id,read:!!n.unread})}>{n.unread?"Mark read":"Mark unread"}</Button>
        </div>
        <p>{new Date(n.created_at).toLocaleString()} · Reference {n.entity_id}</p>
        <p>Email job · {n.state} · Attempts {n.attempts}</p>
        {!!n.failures.length&&<p>Failed attempts · {n.failures.map(v=>new Date(v).toLocaleString()).join(", ")}</p>}
        <details><summary>Email preview</summary><strong>{n.preview.subject}</strong><p>{n.preview.text}</p><code>{n.preview.path}</code></details>
      </li>)}</ul>
      <div className="flex justify-between">
        <Button disabled={busy||!page.offset} onClick={()=>refresh(page.offset-20)}>Previous</Button>
        <Button disabled={busy||!inbox.more} onClick={()=>refresh(page.offset+20)}>Next</Button>
      </div>
    </>}
  </div>;
}
