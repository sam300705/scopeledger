"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";
import type {policy} from "./usage";

type Report={
  asOf:string;configured:boolean;limits:ReturnType<typeof policy>;
  usage:Record<"attempts"|"completed"|"reserved"|"failed"|"cancelled"|"unpriced"|"reported"|"allowance",number>
    & {inputs:number|null;outputs:number|null};
};

export function UsagePanel({workspace}:{workspace:string}){
  const [data,setData]=useState<Report>();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function refresh(){
    setBusy(true);setFailed(false);
    try{
      const res=await fetch("/api/usage?workspace="+encodeURIComponent(workspace),{cache:"no-store"});
      if(!res.ok)throw Error();
      setData(await res.json() as Report);
    }catch{setData(undefined);setFailed(true);}
    finally{setBusy(false);}
  }
  const u=data?.usage,l=data?.limits;
  return <details className="panel space-y-3 text-sm" onToggle={e=>{if(e.currentTarget.open&&!busy)void refresh();}}>
    <summary className="cursor-pointer font-semibold">AI usage and configuration</summary>
    {failed&&<p role="alert">Could not load classifier usage.</p>}
    {data&&u&&<>
      <p>Private classifier · {data.configured?"Connected binding":"Unavailable"} · Last hour ending {new Date(data.asOf).toLocaleString()}</p>
      <p>{u.attempts} attempts · {u.completed} completed · {u.reserved} reserved · {u.failed} failed · {u.cancelled} cancelled</p>
      <p>Reported tokens · Input {u.inputs??"unknown"} · Output {u.outputs??"unknown"}</p>
      <p>Reported cost {u.reported} micros · Reserved allowance for {u.unpriced} attempts without reported costs {u.allowance} micros</p>
      {l?<p>Hourly limits · {l.CLASSIFIER_HOURLY_LIMIT} attempts per organization · {l.CLASSIFIER_USER_LIMIT} per user · {l.CLASSIFIER_BUDGET_MICROS} micros total · {l.CLASSIFIER_CALL_MICROS} micros reserved per call</p>
        :<p>Invalid deployment configuration. Provider calls are disabled.</p>}
      <p>Deployment administrators manage these limits. Allowances count toward limits and may differ from billing. Local and manual reviews are excluded.</p>
    </>}
    <Button variant="outline" disabled={busy} onClick={()=>void refresh()}>{busy?"Loading…":"Refresh usage"}</Button>
  </details>;
}
