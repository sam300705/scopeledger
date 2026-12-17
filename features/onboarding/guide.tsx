"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import type {Workspace} from "@/lib/domain";

const steps=[
  ["organization","Create an organization","Choose the organization currency before adding projects. Check your time zone under Team access.","team"],
  ["client","Add a client","Creating a project adds its company to Clients. Check the contact email and approval permissions there.","projects"],
  ["project","Create a project","Record the agreed scope, budget, rate and delivery date. Keep exclusions explicit.","projects"],
  ["agreement","Upload an agreement","Select the project in Evidence vault. Upload the signed source and wait for extraction.","vault"],
  ["extraction","Review extraction","Compare each passage with the original. Correct its category, explain precedence and save a reviewed draft.","vault"],
  ["baseline","Publish a baseline","Verify the draft and its effective date. Publish before submitting a request to preserve the governing version.","vault"],
  ["request","Submit a linked request","Choose New request for the project with an effective baseline. Include the original wording and request source.","requests"],
  ["analysis","Analyze scope","Open the request and choose Analyze scope. Split the work into items and inspect the supporting and conflicting clauses.","requests"],
  ["review","Confirm or correct findings","An owner or reviewer checks the citations and saves a decision with notes. Ask for clarification if evidence is incomplete.","requests"],
  ["estimate","Create an estimate","Open Commercial estimate. Check costs, fees, concessions, tax and delivery impact before saving.","requests"],
  ["proposal","Prepare a proposal","Create a version from the reviewed estimate. Check exclusions, payment terms, expiry and instructions.","requests"],
  ["issued","Issue the proposal","An owner verifies the authorized contact and independent account ID. Issue the saved version and share its link through an agreed channel.","requests"],
  ["opened","Authenticate the recipient","The named client signs in with their own account and opens the proposal. Never request their credentials.","requests"],
  ["decision","Obtain the client decision","Check the recorded response. A decline ends this path. Only approved work can proceed to delivery.","requests"],
  ["delivery","Record delivery","Open approved work and save the delivery evidence. Preserve the original approval.","requests"],
  ["invoice","Record an invoice","Open Invoice ledger and record the invoice and due date. Cross-check your accounting system.","requests"],
  ["payment","Record a payment","Open Invoice ledger and log funds received with a reference. Check the remaining balance in Commercial report. This app does not collect funds.","requests"],
] as const;
const agreement="Fictional training agreement for Northstar Retail\nResponsive storefront with 12 product templates.\nIncludes two design revision rounds.\nExcludes ERP integration.\nExcludes custom analytics.";
type Progress={steps:Record<string,number>;portal:boolean};
type Props={workspace:Workspace;navigate:(target:string)=>void;fresh:()=>void;busy:boolean};

export function Guide({workspace,navigate,fresh,busy}:Props){
  const owner=workspace.role==="owner";
  function canAct(id:string){
    if(owner)return true;
    if(id==="analysis")return workspace.role!=="viewer";
    if(["extraction","baseline","review"].includes(id))return workspace.role==="reviewer";
    return workspace.role==="editor"&&["client","project","agreement","request","estimate","proposal","delivery"].includes(id);
  }
  const [progress,setProgress]=useState<Progress>();
  const [failed,setFailed]=useState(false);
  const [restart,setRestart]=useState(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!owner)return;
    const controller=new AbortController();
    fetch("/api/onboarding?workspace="+encodeURIComponent(workspace.id),{cache:"no-store",signal:controller.signal})
      .then(async res=>{
        if(!res.ok)throw Error();
        const data=await res.json() as Progress;
        if(!controller.signal.aborted)setProgress(data);
      }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[workspace.id,owner,revision]);
  const portalSteps=new Set<string>(["issued","opened","decision"]);
  const available=steps.filter(([id])=>progress?.portal!==false||!portalSteps.has(id));
  const completed=available.filter(([id])=>progress?.steps[id]).length;
  const next=available.find(([id])=>!progress?.steps[id]);
  return <section className="mx-auto max-w-4xl space-y-5 [overflow-wrap:anywhere]">
    {owner&&<div className="panel space-y-3">
      <h2 className="text-lg font-semibold">Organization progress</h2>
      {failed?<p role="alert">Could not load progress. <Button onClick={()=>{setFailed(false);setRevision(v=>v+1);}}>Try again</Button></p>
        :!progress?<p role="status">Checking saved records…</p>:<>
          <p>{completed} of {available.length} milestones recorded across all projects</p>
          <progress className="w-full accent-emerald-700" aria-label="Recorded milestones" max={available.length} value={completed}/>
          <p className="text-sm">Includes historical activity and any sample records. These steps can come from different requests. Reopen this guide to resume from saved work.</p>
          <Button className="h-auto whitespace-normal" onClick={()=>navigate(next?.[3]??"audit")}>Continue · {next?.[1]??"Inspect evidence history"}</Button>
          {!progress.portal&&<p className="text-sm">Portal steps require independent sign-in and are excluded here. For an external decision use Record client approval with written evidence.</p>}
        </>}
    </div>}
    <div className="panel space-y-3">
      <h2 className="text-lg font-semibold">Fictional walkthrough</h2>
      {!!workspace.demo&&<>
        <p>Choose Commerce platform in Evidence vault. Upload this sample, classify the ERP exclusion and publish with an effective date of today. Create a new request for ERP inventory sync to use that baseline.</p>
        <a className="block underline" download="fictional-northstar.txt" href={"data:text/plain;charset=utf-8,"+encodeURIComponent(agreement)}>Download sample agreement</a>
        <p>Compare the new request with the existing approved SMS shipment notifications. Use fictional evidence and payment references only.</p>
        <Button variant="outline" onClick={()=>navigate("vault")}>Open Evidence vault</Button>
      </>}
      <p>Starting a new demo creates a separate organization with three projects and five requests. Your existing work stays available. Each demo uses one of your 20 organization slots.</p>
      {restart?<div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={fresh}>Create separate demo</Button>
        <Button disabled={busy} variant="outline" onClick={()=>setRestart(false)}>Cancel</Button>
      </div>:<Button variant="outline" onClick={()=>setRestart(true)}>{workspace.demo?"Restart walkthrough":"Try fictional data"}</Button>}
    </div>
    <ol className="panel divide-y">
      {steps.map(([id,title,help,target],index)=>{
        const unavailable=progress?.portal===false&&portalSteps.has(id);
        return <li key={id} className="py-4">
          <h3 className="font-semibold">{index+1}. {title}</h3>
          <p className="my-2 text-sm">{help}</p>
          {progress&&<span className="mr-3 text-sm font-medium">{unavailable?"Independent account required":progress.steps[id]?"Recorded":"No record yet"}</span>}
          {!unavailable&&!canAct(id)&&<p className="text-sm">Ask the organization owner to coordinate this step.</p>}
          {!unavailable&&canAct(id)&&<Button size="sm" variant="outline" aria-label={"Go to "+title} onClick={()=>navigate(target)}>Go to step</Button>}
        </li>;
      })}
      <li className="pt-4"><h3 className="font-semibold">18. Inspect evidence history</h3>
        <p className="my-2 text-sm">Filter the activity log by request or project and check the sequence of decisions and financial records.</p>
        <Button variant="outline" onClick={()=>navigate("audit")}>Inspect evidence history</Button>
      </li>
    </ol>
  </section>;
}
