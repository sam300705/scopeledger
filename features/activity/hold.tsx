"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

type Hold={active:number;revision:number;reason:string};
export function ProjectHold({workspace,project,name,changed}:{workspace:string;project:string;name:string;changed:()=>void}){
  const path="/api/holds?"+new URLSearchParams({workspace,project});
  const [hold,setHold]=useState<Hold>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(path,{signal:controller.signal}).then(async result=>{
      if(!result.ok)throw Error();
      setHold(await result.json() as Hold);
    }).catch(()=>{if(!controller.signal.aborted)setError("Unable to check preservation status.");});
    return ()=>controller.abort();
  },[path]);
  async function update(reason:string){
    if(!hold||busy)return;
    if(hold.active&&!window.confirm("Release the document hold for "+name+"?"))return;
    setBusy(true);setError("");
    try{
      const response=await fetch(path,{method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({reason,active:!hold.active,revision:hold.revision})});
      if(!response.ok)throw Error();
      setHold(await response.json() as Hold);changed();
    }catch{setError("Could not change this hold. Reload to check its current state.");}
    finally{setBusy(false);}
  }
  return <section className="mt-4 space-y-2 border-t pt-4">
    {error&&<p role="alert">{error}</p>}
    {hold&&<>
      <strong>{name} · Document hold {hold.active?"active":"inactive"}</strong>
      <p>While active, this protects source files and prevents changing or discarding saved baseline drafts. Published agreements remain protected after release.</p>
      {hold.reason&&<p className="break-words">Last reason · {hold.reason}</p>}
      <form key={hold.revision} className="flex flex-wrap items-end gap-2" onSubmit={e=>{
        e.preventDefault();void update(String(new FormData(e.currentTarget).get("reason")));
      }}>
        <label className="min-w-0 flex-1">Reason or case reference<Input name="reason" required minLength={5} maxLength={300}/></label>
        <Button disabled={busy} variant="outline">{hold.active?"Release hold":"Apply legal hold"}</Button>
      </form>
    </>}
  </section>;
}
