"use client";

import {useState} from "react";
import {ArrowRight,FileCheck2,Layers,ListChecks,ReceiptText} from "lucide-react";
import {estimateAmount} from "@/lib/domain";

const examples=[
  {name:"Extra page",request:"Can you add a third campaign page?",clause:"Two campaign pages are included. Additional pages require a separate quote.",decision:"Quote the extra page",hours:4},
  {name:"Copy edit",request:"Can we revise the first headline?",clause:"One round of copy changes is included. No revisions have been used.",decision:"Included in scope",hours:1},
  {name:"Translation",request:"Could you add a French version?",clause:"The agreement lists two pages and leaves language support unspecified.",decision:"Clarify with the client",hours:6},
];
const steps=[
  {icon:FileCheck2,title:"Check the agreement",detail:"Review extracted clauses and publish the scope your team will use. Keep amendments linked to earlier versions."},
  {icon:ListChecks,title:"Agree on the change",detail:"Compare a request with the agreed scope. Review the suggested classification and give the client an itemized proposal."},
  {icon:ReceiptText,title:"Track the balance",detail:"Record the client’s decision, delivery and invoices. See payments and outstanding balances separately from approvals."},
];

export function Landing({failure}:{failure?:string}){
  const [index,setIndex]=useState(0);
  const [hours,setHours]=useState(examples[0].hours);
  const sample=examples[index];
  const amount=estimateAmount(hours*60,8500);
  return <main className="mx-auto max-w-6xl px-5 pb-12 sm:px-10">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b py-6">
      <div className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[#104c42]">
        <span className="rounded-lg bg-[#104c42] p-2 text-white"><Layers size={21}/></span>ScopeLedger
      </div>
      <nav className="flex gap-5 text-sm font-medium text-[#24564a]"><a href="#workflow">Workflow</a><a href="#support">Help</a></nav>
    </header>
    <div className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
      <section className="min-w-0">
        <p className="text-xs font-semibold tracking-[.16em] text-[#346858] uppercase">Scope control for agencies</p>
        <h1 className="mt-5 text-[clamp(2.2rem,5vw,4.1rem)] leading-[1.06] font-semibold tracking-[-.045em]">Know what changed before work begins.</h1>
        <p className="my-6 max-w-lg text-lg leading-relaxed text-slate-600">Trace client requests back to the contract, price extra work and keep a record of what the client approved.</p>
        {failure&&<p role="alert" className="mb-4 text-red-800">{failure}</p>}
        <a className="inline-flex items-center gap-3 rounded-lg bg-[#10594c] px-4 py-3 text-sm font-semibold text-white hover:bg-[#104c42]" href="/api/auth/login" target="_top">Sign in or create an account <ArrowRight size={17}/></a>
        <p className="mt-3 text-sm text-slate-600">Your configured identity provider handles registration.</p>
      </section>
      <section aria-label="Fictional change example" className="min-w-0 overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[#e6f2ec] px-5 py-4 text-sm font-medium text-[#164b40]">
          <span>Try a sample request</span><span className="text-xs">Fictional project</span>
        </div>
        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap gap-2">{examples.map((item,i)=><button key={item.name} aria-pressed={i===index}
            className="rounded-full border px-3 py-2 text-sm aria-pressed:bg-[#133a34] aria-pressed:text-white"
            onClick={()=>{setIndex(i);setHours(item.hours);}}>{item.name}</button>)}</div>
          <blockquote className="text-xl leading-snug font-medium">“{sample.request}”</blockquote>
          <div className="border-l-2 border-[#519580] pl-4 text-sm leading-relaxed text-slate-600">
            <strong className="block text-slate-800">Agreement · § 2</strong>{sample.clause}
          </div>
          <label className="block text-sm">Estimated effort · {hours} h at $85/h
            <input className="mt-2 block w-full accent-[#10594c]" type="range" min="1" max="16" value={hours} onChange={e=>setHours(Number(e.target.value))}/>
          </label>
          <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 font-semibold text-[#10594c]">
            <span>{sample.decision}</span><span>{index===2?"Price pending":index===1?"$0 extra":"$"+(amount/100).toFixed(2)}</span>
          </div>
          <p className="text-xs text-slate-600">Illustrative decisions. No information is saved or sent.</p>
        </div>
      </section>
    </div>
    <section id="workflow" aria-label="Workflow" className="grid gap-8 border-y py-10 md:grid-cols-3">
      {steps.map(s=><div key={s.title}><s.icon className="mb-3 text-[#10594c]" size={24}/>
        <h2 className="mb-2 font-semibold">{s.title}</h2><p className="text-sm leading-relaxed text-slate-600">{s.detail}</p></div>)}
    </section>
    <section id="support" className="mx-auto mt-10 max-w-3xl space-y-3">
      <h2 className="text-xl font-semibold">Pilot information</h2>
      {[
        ["Pricing hypothesis","We’re evaluating a subscription per agency with client access included. No price has been set. This page does not collect payment."],
        ["Privacy and records","Workspace members can access project records according to their role. Use Account settings to download personal data with independent sign-in. Closing an account can leave historical agreements, contact details and financial evidence on file."],
        ["Pilot terms and limitations","Only upload material you are authorized to process. Review every recommendation before relying on it. ScopeLedger does not provide legal advice, certified electronic signatures or payment processing."],
        ["Help and support","For a proposal, use the exact link and verified account the agency approved. Ask the sender if access fails. For workspace access, contact the organization owner. After signing in, open How it works for the project workflow."]
      ].map(([title,text])=><details key={title} className="border-b pb-3"><summary className="cursor-pointer py-2 font-medium">{title}</summary><p className="text-sm leading-relaxed text-slate-600">{text}</p></details>)}
    </section>
  </main>;
}
