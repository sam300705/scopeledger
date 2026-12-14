"use client";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {Button} from "@/components/ui/button";
import type {Term,Source} from "@/features/contracts/model";
import {bm25,fuse,tokens,type Score,type Hit} from "./rank";

type Evidence=Term & {file:Pick<Source,"filename"|"revision"|"sha256">};
type Props={query:string;version:string;terms:Term[]};
type Mode="hybrid"|"semantic"|"keyword";

function infer(worker:Worker,terms:Term[],query:string,signal:AbortSignal){
  return new Promise<Score[]>((resolve,reject)=>{
    const timer=setTimeout(()=>finish(),60000);
    function finish(scores?:Score[]){
      clearTimeout(timer);
      signal.removeEventListener("abort",cancel);
      worker.onmessage=null;
      worker.onerror=null;
      if(scores)resolve(scores);else reject(new Error("Semantic search unavailable"));
    }
    function cancel(){finish();}
    signal.addEventListener("abort",cancel,{once:true});
    worker.onmessage=({data})=>finish(data.scores);
    worker.onerror=cancel;
    worker.postMessage({terms:terms.map(({id,text})=>({id,text})),query});
  });
}

export function ClauseSearch({query,version,terms}:Props){
  const worker=useRef<Worker|null>(null);
  const controller=useRef<AbortController|null>(null);
  const [mode,setMode]=useState<Mode>("hybrid");
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [hits,setHits]=useState<(Hit & Evidence)[]>([]);
  useEffect(()=>()=>{controller.current?.abort();worker.current?.terminate();worker.current=null;},[]);
  async function search(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const text=String(new FormData(event.currentTarget).get("search")).trim();
    setHits([]);
    if(!tokens(text).length){setStatus("Enter a feature, limit or client request.");return;}
    const request=new AbortController();
    controller.current=request;
    setBusy(true);
    setStatus(mode==="keyword"?"Finding keywords…":"Comparing clauses on this device…");
    try {
      const lexical=mode==="semantic"?[]:bm25(terms,text);
      let semantic:Score[]=[];
      let fallback=false;
      if(mode!=="keyword"){
        try{
          worker.current??=new Worker("/retrieval-v1/search.js",{type:"module"});
          semantic=await infer(worker.current,terms,text,request.signal);
        } catch {
          worker.current?.terminate();worker.current=null;
          if(request.signal.aborted)return;
          if(mode==="semantic"){setStatus("Semantic search unavailable. Try keyword search.");return;}
          fallback=true;
        }
      }
      const ranked=fuse(lexical,semantic).slice(0,8);
      const response=await fetch("/api/retrieval"+query,{
        method:"POST",headers:{"Content-Type":"application/json"},signal:request.signal,cache:"no-store",
        body:JSON.stringify({version,ids:ranked.map(hit=>hit.id)}),
      });
      if(!response.ok)throw new Error();
      const data=await response.json() as {version:string;items:Evidence[]};
      if(data.version!==version||data.items.length!==ranked.length)throw new Error();
      setHits(data.items.map((item,i)=>{
        if(item.id!==ranked[i].id)throw new Error();
        return {...ranked[i],...item};
      }));
      setStatus((fallback?"Semantic search unavailable. Showing keywords only. ":"")+
        (ranked.length?`${ranked.length} source-verified ${ranked.length===1?"passage":"passages"}. Matches do not determine scope.`:
          "No matching passage. Missing evidence does not establish an exclusion."));
    } catch {
      if(!request.signal.aborted)setStatus("Could not verify the evidence. Refresh the vault and retry.");
    } finally {if(!request.signal.aborted)setBusy(false);}
  }
  return <section className="vault-section" aria-label="Clause retrieval">
    <h2>Find evidence</h2>
    <form className="grid gap-3" onSubmit={search}>
      <label>Client request or keywords
        <input type="search" name="search" placeholder="Can we add another design revision?"
          required maxLength={500} disabled={busy} onChange={()=>{setStatus("");setHits([]);}}/>
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grow">Search method
          <select disabled={busy} value={mode} onChange={e=>{setMode(e.target.value as Mode);setHits([]);setStatus("");}}>
            <option value="hybrid">Hybrid · keywords and meaning</option>
            <option value="keyword">Keywords · BM25</option>
            <option value="semantic">Meaning · MiniLM</option>
          </select>
        </label>
        <Button type="submit" disabled={busy}>Search clauses</Button>
      </div>
      <small>Only this published version. Semantic search runs on your device and downloads about 34 MB on first use.</small>
    </form>
    <p role="status">{status}</p>
    <ol>{hits.map((hit,i)=><li key={hit.id} className="vault-clause">
      <strong>{i+1}. {hit.category}</strong>
      <blockquote className="my-2 whitespace-pre-wrap">{hit.text}</blockquote>
      <small>{[hit.keyword&&"Keyword rank "+hit.keyword,hit.semantic&&"Semantic rank "+hit.semantic].filter(Boolean).join(" · ")}</small>
      <a href={"/api/documents"+query+"&id="+hit.source+"&download=1"}>{hit.file.filename} · r{hit.file.revision} · {hit.anchor}</a>
      <details><summary>Source details</summary><small>Clause {hit.id}</small><small>Baseline {version}</small><small>SHA-256 {hit.file.sha256}</small></details>
    </li>)}</ol>
  </section>;
}
