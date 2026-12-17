"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";

type Data={
  profile:{email:string;created_at:string};
  roles:{name:string;role:string;archived_at:string|null}[];
  history:{action:string;created_at:string}[];
  sessions:{expires_at:number}[];
  responses:{action:string;message:string;created_at:string}[];
};

export function Privacy({pending}:{pending:string|undefined}){
  const [closed,setClosed]=useState(false);
  return <Dialog onOpenChange={open=>{if(!open&&closed)window.location.replace("/");}}>
    <DialogTrigger asChild><Button variant="outline" size="sm">Data and privacy</Button></DialogTrigger>
    <DialogContent className="analysis-dialog">
      <DialogHeader>
        <DialogTitle>Data and privacy</DialogTitle>
        <DialogDescription>Personal records for your signed-in ScopeLedger account.</DialogDescription>
      </DialogHeader>
      <PrivacyDetails pending={pending} onClosed={()=>setClosed(true)}/>
    </DialogContent>
  </Dialog>;
}

function PrivacyDetails({pending,onClosed}:{pending:string|undefined;onClosed:()=>void}){
  const [data,setData]=useState<Data>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [receipt,setReceipt]=useState<{requestId:string;closedAt:string}>();
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/auth/privacy",{signal:controller.signal,cache:"no-store"}).then(async response=>{
      if(!response.ok)throw Error();
      setData(await response.json() as Data);
    }).catch(()=>{if(!controller.signal.aborted)setError("Unable to retrieve account history.");});
    return ()=>controller.abort();
  },[]);
  async function close(form:HTMLFormElement){
    if(busy||!pending)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/auth/privacy",{method:"DELETE",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({requestId:pending,...Object.fromEntries(new FormData(form))})});
      const result=await response.json() as {verified:boolean;error?:string;requestId:string;closedAt:string};
      if(!response.ok||!result.verified)throw Error(result.error??"Check your account status.");
      setReceipt(result);onClosed();
    }catch(e){setError(e instanceof Error?e.message:"Check your account status.");}
    finally{setBusy(false);}
  }
  if(receipt)return <div className="space-y-3 break-words">
    <h3>Account closed and local sessions removed</h3>
    <p>Save this receipt for your records. Request {receipt.requestId} · {receipt.closedAt}</p>
    <Button onClick={()=>window.location.replace("/")}>Return to sign-in</Button>
  </div>;
  if(!data)return <p role="status">{error||"Loading personal records…"}</p>;
  return <div className="space-y-4 text-sm [overflow-wrap:anywhere]">
    <p>{data.profile.email} · Created {data.profile.created_at.slice(0,10)}</p>
    <a href="/api/auth/privacy?download=1" className="underline" download>Download personal records (JSON)</a>
    <p>Includes your profile, account events, session expiry dates, roles, deletion requests and your proposal responses. Workspace documents and other people’s records are excluded.</p>
    <h3 className="font-semibold">Organization roles</h3>
    {data.roles.length?<ul>{data.roles.map((r,i)=><li key={i}>{r.name} · {r.role}{r.archived_at?" · Archived":""}</li>)}</ul>:<p>No organization roles.</p>}
    <p>{data.sessions.length} stored session records · {data.responses.length} proposal responses</p>
    <details><summary>Recent account events</summary>
      <ol>{data.history.map((r,i)=><li key={i}>{new Date(r.created_at).toLocaleString()} · {r.action}</li>)}</ol>
    </details>
    <h3 className="font-semibold">Account closure</h3>
    <p>Closure signs you out everywhere in ScopeLedger and removes your profile and sign-in link. Your identity provider account stays active. Organizations retain evidence, decisions and financial records, which can include your email. Your account reference and security history remain for verification.</p>
    {!pending?<p>Request deletion in Account settings before confirming closure.</p>:data.roles.length?
      <p>Transfer ownership and have your memberships removed before closing this account.</p>:
      <form className="grid gap-3" onSubmit={e=>{e.preventDefault();void close(e.currentTarget);}}>
        <p>Use a session started in the last ten minutes. Active contact links or preservation holds may require agency review. This action cannot be undone.</p>
        <label>Verified email<Input type="email" name="email" required/></label>
        <label>Type DELETE to confirm<Input name="confirm" pattern="DELETE" required autoComplete="off"/></label>
        <Button variant="destructive" disabled={busy}>Permanently close account</Button>
      </form>}
    {error&&<p role="alert">{error}</p>}
  </div>;
}
