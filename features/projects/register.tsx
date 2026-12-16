"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {ActivityLog} from "@/features/activity/activity-log";
import {useCursorPage} from "@/hooks/use-cursor-page";
import type {Member,Project,Workspace} from "@/lib/domain";
import type {Details} from "./model";

type Props={
  workspace:Workspace;
  metrics:Map<string,{approvedAmount:number;count:number}>;
  money:(value:number)=>string;
  view:(project:Project)=>void;
  reload:()=>void;
};
const selectStyle="min-w-0 rounded-md border bg-background p-2 text-sm";

export function ProjectRegister(props:Props){
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("current");
  const [sort,setSort]=useState("newest");
  const query=new URLSearchParams({workspace:props.workspace.id,search,status,sort,limit:"12"}).toString();
  return <>
    <div className="mb-4 flex flex-wrap gap-3">
      <Input className="max-w-sm" type="search" aria-label="Search projects" placeholder="Search project or client" value={search}
        maxLength={160} onChange={e=>setSearch(e.target.value)}/>
      <select className={selectStyle} aria-label="Project status" value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="current">Current projects</option><option value="active">Active</option>
        <option value="paused">Paused</option><option value="completed">Completed</option>
        <option value="archived">Archived</option><option value="all">All projects</option>
      </select>
      <select className={selectStyle} aria-label="Project order" value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
      </select>
    </div>
    <Cards {...props} query={query} key={query}/>
  </>;
}

function Cards({workspace,metrics,money,view,reload,query}:Props&{query:string}){
  const {page,status,failed,stack,navigate}=useCursorPage<Details>("/api/projects",query);
  const [current,setCurrent]=useState<Details>();
  return <>
    <p className="mb-3 text-sm" role="status" tabIndex={-1} ref={status}>
      {failed?"Projects unavailable.":!page?"Loading projects…":!page.items.length?"No matching projects.":"Page "+stack.length+" · Showing "+page.items.length}
    </p>
    {failed&&<Button onClick={()=>navigate(stack)}>Retry</Button>}
    <div className="project-grid">{page?.items.map((p,i)=>{
      const totals=metrics.get(p.id);
      const approved=totals?.approvedAmount??0;
      return <article className="panel project-card" key={p.id}>
        <div className="project-card-top"><span className={"project-avatar c"+i%3}>{p.client.slice(0,1)}</span>
          <span className="subline capitalize">{p.archived_at?"Archived":p.lifecycle} · {totals?.count??0} changes</span></div>
        <p className="eyebrow">{p.client}</p><h2>{p.name}</h2><p className="scope-excerpt">{p.plan.description||p.scope}</p>
        <dl><div><dt>Original budget</dt><dd>{money(p.budget)}</dd></div>
          <div><dt>Approved additions</dt><dd className="green-text">+ {money(approved)}</dd></div>
          <div className="project-total"><dt>Revised value</dt><dd>{money(p.budget+approved)}</dd></div></dl>
        <div className="project-footer"><span>Due {p.due_date}</span><Button variant="ghost" onClick={()=>view(p)}>View scope</Button></div>
        <Button variant="outline" onClick={()=>setCurrent(p)}>Project details</Button>
      </article>;
    })}</div>
    {(stack.length>1||page?.next_cursor)&&<div className="mt-4 flex gap-2">
      <Button disabled={stack.length===1||!page} onClick={()=>navigate(stack.slice(0,-1))}>Previous page</Button>
      <Button disabled={!page?.next_cursor} onClick={()=>page?.next_cursor&&navigate([...stack,page.next_cursor])}>Next page</Button>
    </div>}
    {current&&<Dialog open onOpenChange={open=>{if(!open)setCurrent(undefined);}}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{current.name}</DialogTitle>
          <DialogDescription>{current.client} · Original deadline {current.due_date} · {workspace.currency}</DialogDescription>
        </DialogHeader>
        <Editor workspace={workspace} project={current} reload={reload}/>
        <h3>Project activity</h3>
        <ActivityLog entity={current.id} workspace={workspace.id} timezone={workspace.timezone}/>
      </DialogContent>
    </Dialog>}
  </>;
}

function Editor({workspace:w,project:p,reload}:Pick<Props,"workspace"|"reload">&{project:Details}){
  const [people,setPeople]=useState<Member[]>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [steps,setSteps]=useState(p.plan.milestones);
  const editable=!p.archived_at&&["owner","editor"].includes(w.role);
  useEffect(()=>{
    const controller=new AbortController();
    async function roster(){
      const rows:Member[]=[{id:"owner",role:"owner",email:"Organization owner"}];
      let cursor="";
      do{
        const query=new URLSearchParams({workspace:w.id,limit:"100"});
        if(cursor)query.set("cursor",cursor);
        const response=await fetch("/api/members?"+query,{signal:controller.signal});
        if(!response.ok)throw Error();
        const result=await response.json() as {items:Member[];next_cursor:string|null};
        rows.push(...result.items);
        cursor=result.next_cursor??"";
      }while(cursor);
      if(!controller.signal.aborted)setPeople(rows);
    }
    roster().catch(()=>{if(!controller.signal.aborted)setError("Could not load members. Reopen project details.");});
    return ()=>controller.abort();
  },[w.id]);
  async function save(fields:object){
    setError("");setBusy(true);
    try{
      const response=await fetch("/api/projects?workspace="+encodeURIComponent(w.id),{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:p.id,revision:p.revision,...fields}),
      });
      if(!response.ok)throw Error((await response.json() as {error:string}).error);
      reload();
    }catch(e){setError(e instanceof Error?e.message:"Could not save project.");setBusy(false);}
  }
  return <>
    <form onSubmit={e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget);
      void save({action:"edit",name:form.get("name"),lifecycle:form.get("status"),rate:Math.round(Number(form.get("rate"))*100),
        plan:{description:form.get("description"),lead:form.get("lead"),team:form.getAll("team"),milestones:steps}});
    }}>
      <fieldset disabled={!editable||busy} className="grid min-w-0 gap-4">
        <label>Project name<Input name="name" defaultValue={p.name} required maxLength={160}/></label>
        <label>Description<textarea className="block w-full rounded border p-2" name="description" maxLength={2000} defaultValue={p.plan.description}/></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Hourly rate for new requests<Input name="rate" type="number" step=".01" min=".01" max="1000000" required defaultValue={(p.rate/100).toFixed(2)}/></label>
          <label>Status<select className={selectStyle+" block w-full"} name="status" defaultValue={p.lifecycle}>
            <option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option>
          </select></label>
        </div>
        {people&&<>
          <label>Project owner<select required className={selectStyle+" block w-full"} name="lead" defaultValue={p.plan.lead}>
            {!people.some(m=>m.id===p.plan.lead)&&<option disabled value={p.plan.lead}>Former member · reassign</option>}
            {people.map(m=><option key={m.id} value={m.id}>{m.email}</option>)}
          </select></label>
          <fieldset className="max-h-32 overflow-auto"><legend>Additional team members</legend>
            {people.map(m=><label className="block break-all" key={m.id}><input type="checkbox" name="team" value={m.id} defaultChecked={p.plan.team.includes(m.id)}/> {m.email}</label>)}
          </fieldset>
        </>}
        <h3>Delivery milestones</h3>
        {steps.map((step,i)=>{
          const change=(data:Partial<typeof step>)=>setSteps(steps.map((s,j)=>i===j?{...s,...data}:s));
          return <div className="grid items-center gap-2 sm:grid-cols-[1fr_10rem_auto_auto]" key={i}>
            <Input aria-label={"Milestone "+(i+1)} required maxLength={120} value={step.title} onChange={e=>change({title:e.target.value})}/>
            <Input aria-label={"Due date "+(i+1)} type="date" required value={step.due} onChange={e=>change({due:e.target.value})}/>
            <label><input type="checkbox" checked={step.done} onChange={e=>change({done:e.target.checked})}/> Done</label>
            <Button type="button" variant="ghost" onClick={()=>setSteps(steps.filter((_,j)=>j!==i))}>Remove</Button>
          </div>;
        })}
        {editable&&<div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={steps.length>=30} onClick={()=>setSteps([...steps,{title:"",due:p.due_date,done:false}])}>Add milestone</Button>
          <Button disabled={!people}>Save project</Button>
        </div>}
      </fieldset>
    </form>
    {w.role==="owner"&&<Button variant="outline" disabled={busy} onClick={()=>{
      if(p.archived_at||window.confirm("Archive this project? Existing records stay available. New requests will be blocked.")){
        void save({action:p.archived_at?"restore":"archive"});
      }
    }}>{p.archived_at?"Restore project":"Archive project"}</Button>}
    {error&&<p role="alert">{error}</p>}
  </>;
}
