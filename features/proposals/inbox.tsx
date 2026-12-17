"use client";

import Link from "next/link";
import {useEffect,useState} from "react";

type Assignment={
  id:string;agency:string;project:string;request:string;version:number;
  status:string;expires:string;zone:string;
};

export default function Inbox(){
  const [issues,setIssues]=useState<Assignment[]>();
  const [status,setStatus]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/portal",{cache:"no-store",signal:controller.signal}).then(async res=>{
      if(res.ok)setIssues((await res.json() as {issues:Assignment[]}).issues);
      else setStatus(res.status);
    }).catch(()=>{if(!controller.signal.aborted)setStatus(503);});
    return ()=>controller.abort();
  },[]);
  return <main className="mx-auto max-w-3xl space-y-5 p-5 [overflow-wrap:anywhere] sm:p-10">
    <Link href="/" className="underline">ScopeLedger</Link>
    <h1 className="text-3xl font-semibold">Assigned proposals</h1>
    {!issues?<div role="status">{status===401||status===403
      ?<a className="underline" href="/api/auth/login?proposal=inbox">Sign in with your recipient account</a>
      :status?<a className="underline" href="/portal">Unable to load proposals. Try again</a>:"Loading proposals…"}</div>
      :issues.length===0?<p>No proposals are available for this account. Check which email address the agency used.</p>
      :<ul className="space-y-3">{issues.map(item=><li key={item.id}>
        <a className="block space-y-2 rounded-xl border p-5 hover:bg-muted" href={"/portal?id="+item.id}>
          <p className="text-sm">{item.agency} · {item.project}</p>
          <h2 className="font-semibold">{item.request}</h2>
          <p className="text-sm">Version {item.version} · {item.status==="issued"
            ?"Awaiting decision · Expires "+item.expires+" ("+item.zone+")":item.status}</p>
        </a>
      </li>)}</ul>}
  </main>;
}
