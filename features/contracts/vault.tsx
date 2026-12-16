"use client";
import {changedSpan,impact,conflicts} from "./impact";
import {ClauseSearch} from "@/features/retrieval/search";

import {useEffect,useState,type FormEvent} from "react";
import {FileText,Layers,Upload} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {Project,Role} from "@/lib/domain";
import {categories,kinds,maxBytes,type Clause,type Snapshot,type Source,type Term,type Vault,type Version} from "./model";

async function api<T>(path:string,init?:RequestInit):Promise<T> {
  const result=await fetch("/api/"+path,{cache:"no-store",...init});
  const data=await result.json() as T & {error?:string};
  if(!result.ok) throw new Error(data.error||"Unable to load this record.");
  return data;
}
function write(method:string,payload:unknown) {
  return {method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)};
}
function message(error:unknown) {
  return error instanceof Error ? error.message : "Request failed. Try again.";
}
type Props={workspace:string;projects:Project[];role:Role;initial:string;baseline?:string};
export function EvidenceVault({workspace,projects,role,initial,baseline}:Props) {
  const [selected,setSelected]=useState(initial);
  const project=projects.find(p=>p.id===selected)??projects[0];
  if(!project) return <p className="panel p-6">Create a project before uploading an agreement.</p>;
  const query="?"+new URLSearchParams({workspace,project:project.id});
  return <div className="vault">
    <label>Project
      <select value={project.id} onChange={e=>setSelected(e.target.value)}>
        {projects.map(p=><option key={p.id} value={p.id}>{p.name} · {p.client}</option>)}
      </select>
    </label>
    <details className="panel p-4">
      <summary>Original project scope · {project.name}</summary>
      <p className="mt-3 whitespace-pre-wrap">{project.scope}</p>
    </details>
    <ProjectVault key={query} query={query} role={role} linked={project.id===initial?baseline:undefined}/>
  </div>;
}

function ProjectVault({query,role,linked}:{query:string;role:Role;linked?:string}) {
  const [vault,setVault]=useState<Vault>();
  const [selected,setSelected]=useState(linked??"");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [reload,setReload]=useState(0);
  const edit=role==="owner"||role==="editor";
  const review=role==="owner"||role==="reviewer";
  useEffect(()=>{
    let active=true;
    api<Vault>("baselines"+query).then(data=>{
      if(active)setVault(data);
    }).catch(e=>{if(active)setError(message(e));});
    return ()=>{active=false;};
  },[query,reload]);

  function refresh(id:string,text:string) {
    setNotice(text);
    setSelected(id);
    setError("");
    setReload(n=>n+1);
  }

  async function inventory(){
    setBusy(true);setError("");setNotice("");
    try{
      const report=await api<{missing:string[];invalid:string[];orphaned:number;pending:number;uploaded:number}>("documents"+query+"&inventory=1");
      const names=(ids:string[])=>ids.map(id=>vault?.sources.find(s=>s.id===id)?.filename??id).join(", ")||"none";
      setNotice(`Missing objects · ${names(report.missing)}. Invalid clauses · ${names(report.invalid)}. Unlinked objects · ${report.orphaned}. Pending deletions · ${report.pending}. Awaiting processing · ${report.uploaded}.`);
    }catch(e){setError(message(e));}finally{setBusy(false);}
  }

  async function remove(file:Source){
    if(!window.confirm("Remove "+file.filename+" and its extracted clauses? This cannot be undone."))return;
    setBusy(true);setError("");setNotice("");
    try{
      const result=await api<{pending:boolean}>("documents"+query,write("DELETE",{id:file.id,sha256:file.sha256}));
      setVault(undefined);
      refresh("",result.pending?"Removed from vault. Storage cleanup pending.":"Unused source removed. The activity history is retained.");
    }catch(e){setError(message(e));}
    finally{setBusy(false);}
  }

  async function upload(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const fields=new FormData(form);
    const file=fields.get("file") as File;
    if(!file.size||file.size>(vault?.uploadLimit??maxBytes)){setError("Choose a nonempty file within the displayed limit.");return;}
    const params=new URLSearchParams({kind:String(fields.get("kind"))});
    const previous=fields.get("previous");
    if(previous) params.set("predecessor",String(previous));
    setBusy(true);setError("");setNotice("");
    try {
      const result=await api<Source>("documents"+query+"&"+params,{
        method:"POST",headers:{"Content-Type":"application/octet-stream","X-Document-Name":encodeURIComponent(file.name)},body:file,
      });
      form.reset();
      refresh(result.id,result.status==="uploaded"?"Queued for extraction. Refresh the vault to see progress.":result.status==="ready"?"Source available for review. Identical files reuse the original record.":"File quarantined. Check the reason below.");
    } catch(e) {setError(message(e));}
    finally {setBusy(false);}
  }
  const versions=vault?.versions??[];
  const sources=vault?.sources??[];
  const draft=versions.find(v=>!v.published_at);
  const latest=versions.find(v=>v.published_at);
  const current=versions.find(v=>v.id===vault?.effective);
  const active=selected||draft?.id||current?.id||versions[0]?.id||sources[0]?.id;
  const version=versions.find(v=>v.id===active);
  const source=sources.find(s=>s.id===(version?.source_id??active));
  const used=sources.length>0&&versions.some(v=>v.source_id===source?.id);
  const previous=version ? versions.find(v=>v.id===version.parent_id) : latest;
  function select(id:string){setSelected(id);setError("");setNotice("");}

  return <>
    <div className="panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><small>Current baseline</small><h2>{current?`Version ${current.version} · effective ${current.effective_date}`:"No effective baseline"}</h2></div>
        {role==="owner"&&<Button variant="outline" disabled={busy} onClick={()=>void inventory()}>Check storage</Button>}
        {current&&<Button variant="outline" onClick={()=>select(current.id)}>View current</Button>}
      </div>
      {edit&&<form className="vault-upload" onSubmit={upload}>
        <label>Agreement file<input required type="file" name="file" accept=".pdf,.docx,.txt"/></label>
        <label>Document type<select name="kind">{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
        <label>Document history<select name="previous">
          <option value="">New document</option>
          {sources.filter(s=>!sources.some(o=>o.predecessor===s.id)).map(s=>
            <option key={s.id} value={s.id}>Revision of {s.filename} · r{s.revision}</option>)}
        </select></label>
        <Button disabled={busy||!vault}><Upload size={16}/>{busy?"Extracting…":"Upload & extract"}</Button>
        <small className="col-span-full">Text PDF, DOCX or UTF-8 TXT · {(vault?.uploadLimit??maxBytes).toLocaleString()} bytes maximum. Check the original for tables, images and omissions. Scans require a checked OCR copy.</small>
      </form>}
    </div>
    {sources.some(s=>s.status==="uploaded")&&<Button variant="outline" onClick={()=>refresh(selected,"")}>Refresh processing status</Button>}
    {notice&&<p role="status">{notice}</p>}
    {error&&<p role="alert">{error} <Button variant="outline" onClick={()=>refresh(selected,"")}>Refresh vault</Button></p>}
    {!vault&&!error&&<p role="status">Loading evidence…</p>}
    {vault&&<div className="vault-layout">
      <aside className="panel p-4">
        <h2>Baselines</h2>
        {!versions.length&&<p>Review a source to start version 1.</p>}
        {versions.map(v=><button type="button" key={v.id} aria-pressed={v.id===active} onClick={()=>select(v.id)}>
          <Layers size={16}/>Version {v.version} · {!v.published_at?"Draft":v.id===current?.id?"Current":v.effective_date>new Date().toISOString().slice(0,10)?"Scheduled":"Historical"}
        </button>)}
        <h2 className="mt-5">Sources · {sources.length}</h2>
        {sources.map(s=><button type="button" key={s.id} aria-pressed={s.id===active} onClick={()=>select(s.id)}>
          <FileText size={16}/><span>{s.filename}<small>r{s.revision} · {s.kind} · {s.status}</small></span>
        </button>)}
      </aside>
      <div className="panel min-w-0 p-5">
        {role==="owner"&&source&&!used&&!sources.some(s=>s.predecessor===source.id)&&
          <Button variant="outline" disabled={busy} onClick={()=>void remove(source)}>Remove unused source</Button>}
        {!source?<p>Select an agreement to inspect its extracted text and source references.</p>:
          <Review key={active+":"+reload} {...{query,source,sources,version,previous,refresh}}
            allowSave={review&&!version?.published_at&&(!draft||draft.id===version?.id)&&(!used||!!version)}
            canRetry={edit} blocked={!!draft&&!version&&!used}/>}
      </div>
    </div>}
  </>;
}

type ReviewProps={
  query:string;source:Source;sources:Source[];version?:Version;previous?:Version;
  allowSave:boolean;canRetry:boolean;blocked:boolean;refresh:(id:string,text:string)=>void;
};
function Review({query,source,sources,version,previous,allowSave,canRetry,blocked,refresh}:ReviewProps) {
  const [loaded,setLoaded]=useState<{clauses:Clause[];prior:Term[];snapshot?:Snapshot}>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const path="documents"+query+"&id="+source.id;
  const baseline="baselines"+query;
  useEffect(()=>{
    if(source.status!=="ready")return;
    let active=true;
    Promise.all([
      api<{clauses:Clause[]}>(path),
      previous?api<Snapshot>(baseline+"&id="+previous.id):undefined,
      version?api<Snapshot>(baseline+"&id="+version.id):undefined,
    ]).then(([data,prior,snapshot])=>{
      if(active)setLoaded({clauses:data.clauses,prior:prior?.terms??[],snapshot});
    }).catch(e=>{if(active)setError(message(e));});
    return ()=>{active=false;};
  },[path,baseline,source.status,previous,version]);
  async function run(operation:()=>Promise<void>){
    setBusy(true);setError("");
    try {await operation();} catch(e){setError(message(e));} finally {setBusy(false);}
  }
  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!loaded)return;
    const form=new FormData(event.currentTarget);
    const decisions=loaded.clauses.map(c=>({
      category:form.get(c.id),replaces:form.get("replace-"+c.id)||undefined,
    }));
    void run(async()=>{
      const result=await api<{id:string}>(baseline,write("POST",{
        source:source.id,draft:version?.id,parent:previous?.id??null,
        version:(previous?.version??0)+1,revision:version?.revision??0,
        decisions,retired:form.getAll("retired"),effective:form.get("effective"),reason:form.get("reason"),
      }));
      refresh(result.id,"Review saved. Check the proposed changes before publishing.");
    });
  }
  function decide(action:"publish"|"discard"){
    if(!version)return;
    if(action==="discard"&&!window.confirm("Discard this draft? The source document will remain in the vault."))return;
    void run(async()=>{
      await api(baseline,write("PATCH",{action,id:version.id,revision:version.revision,confirmed:true}));
      refresh(action==="publish"?version.id:source.id,action==="publish"?"Baseline published.":"Draft discarded.");
    });
  }
  const byId=(id:string)=>sources.find(s=>s.id===id);
  const selected=loaded?.snapshot?.terms??[];
  return <>
    <small>{source.kind} · Revision {source.revision}</small>
    <h2>{source.filename}</h2>
    <p>Uploaded by {source.uploaded_by} · {source.created_at.slice(0,10)}</p>
    {source.predecessor&&<p>Revises {byId(source.predecessor)?.filename}</p>}
    <details><summary>File fingerprint</summary><code>SHA-256 {source.sha256}</code></details>
    {source.status==="ready"&&<a href={"/api/"+path+"&download=1"}>Download original</a>}
    {source.issue&&<p role="alert">{source.issue}</p>}
    {source.status==="uploaded"&&canRetry&&<Button disabled={busy} onClick={()=>run(async()=>{
      await api("documents"+query,write("PATCH",{id:source.id}));refresh(source.id,"Processing status refreshed.");
    })}>Retry extraction</Button>}
    {blocked&&<p>Finish or discard the open draft before starting another review.</p>}
    {source.status==="ready"&&!loaded&&!error&&<p role="status">Loading clauses…</p>}
    {loaded&&version&&<section className="vault-section">
      <h2>Version {version.version} · {version.published_at?"Published":"Draft"}</h2>
      <p>Effective {version.effective_date} · Reviewed by {version.reviewer} on {version.reviewed_at.slice(0,10)}</p>
      {version.published_at&&<p>Published by {version.published_by} on {version.published_at.slice(0,10)}</p>}
      <p>{version.reason}</p>
      {version.published_at&&<ClauseSearch key={query+version.id} query={query} version={version.id} terms={selected}/>}
      <Comparison prior={loaded.prior} terms={selected} sources={sources} query={query}/>
      <p>{loaded.snapshot?.ignored.length} source clauses marked outside this baseline.</p>
      {allowSave&&<div className="mt-4 grid gap-3">
        <label className="vault-check"><input type="checkbox" checked={confirmed} disabled={dirty}
          onChange={e=>setConfirmed(e.target.checked)}/>I verified the original agreement, effective date and precedence of these terms.</label>
        <div className="flex flex-wrap gap-2"><Button disabled={busy||dirty||!confirmed} onClick={()=>decide("publish")}>Publish baseline</Button>
          <Button variant="outline" disabled={busy} onClick={()=>decide("discard")}>Discard draft</Button></div>
        {dirty&&<p>Save your edits before publishing.</p>}
      </div>}
    </section>}
    {loaded&&<form onSubmit={save} onChange={()=>{setDirty(true);setConfirmed(false);}} className="vault-section">
      <h2>{allowSave?"Review source clauses":"Extracted source"} · {loaded.clauses.length}</h2>
      {allowSave&&<p>Check each suggested category against the original. Choose a category or Ignore for every passage. Suggestions use keywords.</p>}
      {allowSave&&loaded.prior.length>0&&<details><summary>Prior terms · retained unless replaced or retired</summary>
        {loaded.prior.map((term,i)=><label key={term.id} className="vault-check">
          <input type="checkbox" name="retired" value={term.id} defaultChecked={loaded.snapshot?.retired.includes(term.id)}/>
          Retire {i+1}. {term.text}</label>)}
      </details>}
      {loaded.clauses.map((c,i)=>{
        const term=selected.find(v=>v.id===c.id);
        return <div className="vault-clause" key={c.id}>
          <small>{c.anchor} · Suggested {c.suggestion.toLowerCase()}</small>
          <p>{c.text}</p>
          {allowSave&&<div className="vault-fields">
            <label>Clause {i+1} category<select name={c.id} required defaultValue={term?.category??(version?"Ignore":"")}>
              <option value="">Choose a category</option>{[...categories,"Ignore"].map(k=><option key={k}>{k}</option>)}
            </select></label>
            {!!loaded.prior.length&&<label>Relationship<select name={"replace-"+c.id} defaultValue={term?.replaces??""}>
              <option value="">No replacement</option>
              {loaded.prior.map((t,j)=><option value={t.id} key={t.id}>Replace {j+1}. {t.text.slice(0,80)}</option>)}
            </select></label>}
          </div>}
        </div>;
      })}
      {allowSave&&<div className="grid gap-4">
        <label>Effective date<input type="date" name="effective" required min={previous?.effective_date} defaultValue={version?.effective_date??new Date().toISOString().slice(0,10)}/></label>
        <label>Review and precedence notes<textarea required name="reason" minLength={5} maxLength={500} defaultValue={version?.reason}
          placeholder="Which agreement controls, and why?"/></label>
        <Button disabled={busy}>Save reviewed draft</Button>
      </div>}
    </form>}
    {error&&<p role="alert">{error}</p>}
  </>;
}

function Comparison({prior,terms,sources,query}:{prior:Term[];terms:Term[];sources:Source[];query:string}) {
  const pairs=conflicts(terms);
  function evidence(term:Term,other?:Term) {
    const [prefix,change,suffix]=other?changedSpan(term.text,other.text):[term.text,"",""];
    const source=sources.find(s=>s.id===term.source);
    return <div><small>{term.category}</small><p>{prefix}{change&&<mark>{change}</mark>}{suffix}</p>
      <a href={"/api/documents"+query+"&id="+term.source+"&download=1"}>
        {source?.filename} · r{source?.revision} · {term.anchor}</a></div>;
  }
  const priorIds=new Set(prior.map(t=>t.id));
  return <div className="mt-4">
    {pairs.length>0&&<section className="my-4 rounded-md border border-amber-300 bg-amber-50 p-4">
      <h3>Check precedence before relying on these terms</h3>
      <p>These are possible conflicts. Up to ten pairs are shown.</p>
      {pairs.map(({first,second,reason})=><details key={first.id+second.id}>
        <summary className="cursor-pointer">{reason} · {first.anchor} / {second.anchor}</summary>
        <div className="vault-fields">{evidence(first)}{evidence(second)}</div>
      </details>)}
    </section>}
    {prior.map(old=>{
      const next=terms.find(t=>t.id===old.id||t.replaces===old.id);
      return <div key={old.id} className="vault-clause">
        <strong>{!next?"Removed":old.id===next.id?"Retained":"Modified"}</strong>
        {next&&old.id!==next.id?<div className="vault-fields">
          <div><strong>Previous</strong>{evidence(old,next)}</div>
          <div><strong>Replacement</strong>{evidence(next,old)}</div>
          <p className="col-span-full">{impact(old,next)}</p>
        </div>:evidence(old)}
      </div>;
    })}
    {terms.filter(t=>!priorIds.has(t.id)&&(!t.replaces||!priorIds.has(t.replaces))).map(t=>
      <div key={t.id} className="vault-clause"><strong>Added</strong>{evidence(t)}</div>)}
  </div>;
}
