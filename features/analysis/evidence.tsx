"use client";

import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import type {Clause,Snapshot} from "@/features/contracts/model";
import type {Evidence,Finding} from "./domain";

type Baseline=Pick<Snapshot,"terms"> & {version:number;effective_date:string;reason:string;filename:string;revision:number;later:number};

function Highlight({text,match}:{text:string;match:string}){
  const words=match.match(/[\p{L}\p{N}]+/gu)?.filter(w=>w.length>2||/^\d+$/.test(w)).slice(0,30);
  if(!words?.length)return text;
  const pattern=new RegExp("("+words.join("|")+")","giu");
  return <>{text.split(pattern).map((part,i)=>i%2?<mark key={i}>{part}</mark>:part)}</>;
}

export function Citation({term,query,match,label}:{term:Evidence;query:string;match:string;label:string}){
  const [context,setContext]=useState<Clause[]>();
  const [loading,setLoading]=useState(false);
  const [failed,setFailed]=useState(false);
  const url="/api/documents"+query+"&id="+encodeURIComponent(term.source);
  async function inspect(){
    if(context){setContext(undefined);return;}
    setLoading(true);setFailed(false);
    try{
      const res=await fetch(url,{cache:"no-store"});
      if(!res.ok)throw Error();
      const source=await res.json() as {id:string;clauses:Clause[]};
      const index=source.clauses.findIndex(c=>c.id===term.id&&c.source===term.source&&c.anchor===term.anchor&&c.text===term.text);
      if(source.id!==term.source||index<0)throw Error();
      setContext(source.clauses.slice(Math.max(0,index-1),index+2));
    }catch{setFailed(true);}
    finally{setLoading(false);}
  }
  return <article className="vault-clause space-y-2">
    <strong>{label} · {term.category}</strong>
    <p><Highlight text={term.text} match={match}/></p>
    <a href={url+"&download=1"}>{term.file.filename} · r{term.file.revision} · {term.anchor}</a>
    <small className="block">Clause {term.id}{term.replaces&&" · Replaces "+term.replaces}</small>
    <Button variant="outline" disabled={loading} aria-expanded={!!context} onClick={()=>void inspect()}>
      {loading?"Checking source…":context?"Hide source context":"Show source context"}
    </Button>
    {failed&&<p role="alert">Could not verify this passage. Check the original document before deciding.</p>}
    {context&&<div className="space-y-2 border-t pt-2">
      <small>Extracted text in document order. Adjacent passages may be outside the baseline.</small>
      {context.map(c=><p key={c.id} className={c.id===term.id?"font-semibold":""}>{c.anchor} · {c.text}</p>)}
    </div>}
  </article>;
}

export function PinnedEvidence({query,id,item,evidence}:{query:string;id:string;item?:Finding;evidence:Evidence[]}){
  const [baseline,setBaseline]=useState<Baseline>();
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [search,setSearch]=useState("");
  const [offset,setOffset]=useState(0);
  const [results,setResults]=useState<Evidence[]>();
  const [failed,setFailed]=useState(false);
  const phrase=search.trim().toLowerCase();
  const matches=baseline?.terms.filter(t=>t.text.toLowerCase().includes(phrase))??[];
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/baselines"+query+"&context=1&id="+id,{signal:controller.signal,cache:"no-store"})
      .then(async res=>{
        if(!res.ok)throw Error();
        const value=await res.json() as Baseline;
        if(!controller.signal.aborted)setBaseline(value);
      }).catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[query,id,retry]);
  useEffect(()=>{
    if(!baseline||!phrase)return;
    const ids=baseline.terms.filter(t=>t.text.toLowerCase().includes(phrase)).slice(offset,offset+5).map(t=>t.id);
    if(!ids.length)return;
    const controller=new AbortController();
    const timer=setTimeout(()=>{
      fetch("/api/retrieval"+query,{method:"POST",headers:{"Content-Type":"application/json"},
        signal:controller.signal,body:JSON.stringify({version:id,ids})}).then(async res=>{
          if(!res.ok)throw Error();
          const value=await res.json() as {items:Evidence[]};
          if(!controller.signal.aborted)setResults(value.items);
        }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    },250);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[query,id,baseline,phrase,offset,retry]);
  function page(n:number){
    setOffset(n);setResults(undefined);setFailed(false);
  }
  return <>
    {error?<p role="alert">Baseline unavailable. <Button onClick={()=>{setError(false);setRetry(n=>n+1);}}>Retry</Button></p>
      :baseline?<div className="space-y-2">
        <strong>Pinned baseline · Version {baseline.version}</strong>
        <p>{baseline.filename} · r{baseline.revision} · Effective {baseline.effective_date}</p>
        <details><summary>Precedence and amendments</summary><p>{baseline.reason}</p>
          <p>Later published versions · {baseline.later}. This request keeps its original baseline.</p></details>
        <label>Search pinned clauses<input type="search" maxLength={160} value={search} onChange={e=>{
          const value=e.target.value;
          if(value.trim().toLowerCase()!==phrase)page(0);
          setSearch(value);
        }}/></label>
      </div>:<p>Loading baseline…</p>}
    {phrase?<div>
      <Button variant="outline" onClick={()=>{setSearch("");page(0);}}>Clear search</Button>
      {failed?<p role="alert">Search results could not be verified. <Button onClick={()=>{page(offset);setRetry(n=>n+1);}}>Retry</Button></p>
        :<p role="status">{!matches.length?"No matching clauses.":!results?"Checking matches…":(offset+1)+"–"+(offset+results.length)+" of "+matches.length+" clauses"}</p>}
      {results?.map(term=><Citation key={term.id} term={term} query={query} match={phrase} label="Search result"/>)}
      {offset>0&&<Button variant="outline" onClick={()=>page(offset-5)}>Previous matches</Button>}
      {offset+5<matches.length&&<Button variant="outline" onClick={()=>page(offset+5)}>More matches</Button>}
    </div>:item?.retrieval_candidates.map(key=>{
      const term=evidence.find(c=>c.id===key);
      if(!term)return <p role="alert" key={key}>Missing citation. Check the agreement.</p>;
      const label=[item.conflicting_evidence.includes(key)?"Conflicting":item.supporting_evidence.includes(key)?"Cited":"Candidate"];
      if(item.dependencies?.includes(key))label.push("Dependency");
      if(item.applicable_constraints.includes(key))label.push("Constraint");
      return <Citation key={key} term={term} query={query} match={item.item} label={label.join(" · ")}/>;
    })}
  </>;
}
