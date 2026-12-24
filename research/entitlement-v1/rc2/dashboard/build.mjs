import {readFileSync} from 'node:fs';
import {catalog,build} from '../benchmarks/public.mjs';
import {prepare} from '../authority/v2.mjs';
import {session} from '../api/index.mjs';
import {inspect} from '../evidence/index.mjs';
const data={};
for(const [id,name] of catalog){
  const x=build(id), base=x.base??x;
  const ctx={scope:base.packet.scope,allowed:true,epoch:1};
  const api=session(()=>ctx,()=>x);
  const decision=api.request('evaluate');
  if(decision.outcome==='unavailable') throw Error('Invalid fixture '+id);
  const item={id,name,decision,events:[],sources:[],rules:[],conflicts:[],mandates:[]};
  if(decision.visibleDigest){
    const {p,clauses}=prepare(base,ctx.scope);
    item.events=p.events.slice().sort((a,b)=>a.effectiveAt.localeCompare(b.effectiveAt)||a.sequence-b.sequence)
      .map(({action,id,actor,effectiveAt,target})=>({action,id,actor,effectiveAt,target}));
    item.sources=p.sources.map(({id,text,revision})=>({id,text,revision}));
    item.mandates=p.mandates.map(({id,actor,action,effect,issuer,parent})=>({id,actor,action,effect,issuer,parent}));
    item.rules=clauses.map(c=>c.kind);
    item.conflicts=inspect(p.sources).conflicts;
  }
  data[id]=item;
}
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const script='const catalog='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+file('client.js');
process.stdout.write(file('shell.html').replace('/*css*/',()=>file('theme.css')).replace('/*js*/',()=>script));
