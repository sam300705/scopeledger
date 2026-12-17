"use client";
import {ProjectHold} from "./hold";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import type {Project} from "@/lib/domain";
import {categories} from "./filters";
import {ActivityLog} from "./activity-log";

export function Timeline({workspace,timezone,projects,owner}:{workspace:string;timezone:string;projects:Project[];owner:boolean}){
  const [query,setQuery]=useState("");
  const [revision,setRevision]=useState(0);
  const [error,setError]=useState("");
  const params=new URLSearchParams(query);
  const project=params.get("project");
  const select="block h-9 w-full rounded-md border px-2";
  const path="/api/evidence?workspace="+encodeURIComponent(workspace);
  return <div className="space-y-4">
    <section className="panel p-4 text-sm">
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onReset={()=>{setQuery("");setError("");}} onSubmit={e=>{
        e.preventDefault();
        const values=new URLSearchParams();
        for(const [name,value] of new FormData(e.currentTarget))if(String(value).trim())values.set(name,String(value).trim());
        if((values.get("from")??"")>(values.get("to")??"9999-12-31")){setError("Choose an end date on or after the start.");return;}
        setError("");setQuery(values.toString());
      }}>
        <label>Search evidence<Input name="search" maxLength={200} placeholder="Action, detail or reference"/></label>
        <label>Exact actor<Input name="actor" maxLength={254} placeholder="Email or service name"/></label>
        <label>Project filter<select className={select} name="project"><option value="">All projects</option>
          {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Category<select name="category" className={select}><option value="">All categories</option>
          {Object.keys(categories).map(k=><option key={k} value={k}>{k[0].toUpperCase()+k.slice(1)}</option>)}</select></label>
        <label>From (UTC)<Input type="date" name="from"/></label>
        <label>Through (UTC)<Input type="date" name="to"/></label>
        <div className="flex gap-2"><Button type="submit">Apply filters</Button><Button type="reset" variant="outline">Clear</Button></div>
      </form>
      {error&&<p role="alert">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-4">
        {["csv","json","summary"].map(f=><a key={f} className="underline" download href={path+"&"+query+"&format="+f}>
          {f==="summary"?"Audit summary":"Filtered "+f.toUpperCase()}</a>)}
      </div>
      {owner&&project&&<p className="mt-4">Includes internal prices and review notes for the entire selected project, regardless of timeline filters.{" "}
        <a className="underline" download href={path+"&format=bundle&project="+encodeURIComponent(project)}>Download private project bundle</a></p>}
      {owner&&project&&<ProjectHold key={project} project={project} workspace={workspace} name={projects.find(p=>p.id===project)?.name??project} changed={()=>setRevision(r=>r+1)}/>}
    </section>
    <ActivityLog key={query+":"+revision} workspace={workspace} timezone={timezone} query={query}/>
  </div>;
}
