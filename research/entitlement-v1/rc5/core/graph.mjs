import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {check,locate} from '../../rc3/core/intake.mjs';
import {instant,verifyDoc} from '../../rc4/captain/review.mjs';
const version='rc5.knowledge.1';
const key=(id,rev)=>JSON.stringify([id,rev]);
export function validate(graph,docs){
 check(graph.version===version&&graph.ok===true&&graph.authority===false,'GRAPH');
 const docsById=new Map(docs.map(d=>[key(d.id,d.revision),d]));
 check(docsById.size===docs.length,'DUPLICATE');
 const nodes=new Set(),edges=new Set();
 for(const [items,set] of [[graph.nodes,nodes],[graph.edges,edges]]){
  for(const x of items){
   check(typeof x.id==='string'&&x.kind&&!set.has(x.id)&&x.citations.length,'IDENTITY');
   if(set===edges)check(nodes.has(x.from)&&nodes.has(x.to),'ENDPOINT');
   set.add(x.id);
  }
 }
 for(const x of [...graph.nodes,...graph.edges,...graph.warnings]){
   for(const c of x.citations){
    const d=docsById.get(key(c.sourceId,c.revision));
    check(d&&locate(d,{...c,id:c.sourceId}).quote===c.quote,'CITATION');
   }
 }
 return graph;
}
export function graph(records,T,K){
 instant(T);instant(K);
 const documents=records.filter(x=>instant(x.r)<=K&&instant(x.e)<=T).map(({d,e,r})=>{
  verifyDoc(d);return {document:d,effectiveAt:e,recordedAt:r};
 });
 const input=JSON.stringify({version,T,K,documents});
 check(Buffer.byteLength(input)<=64*1024*1024,'LIMIT');
 const run=spawnSync('python3',['-B',fileURLToPath(new URL('../knowledge/build_graph.py',import.meta.url))],
   {input,encoding:'utf8',maxBuffer:64*1024*1024,timeout:15000,killSignal:'SIGKILL'});
 check(!run.error&&run.status===0&&!run.stderr,'WORKER');
 return validate(JSON.parse(run.stdout),documents.map(x=>x.document));
}
export function paths(g,hits,limit=20){
 const neighbors=new Map(g.nodes.map(n=>[n.id,[]]));
 for(const e of g.edges){
  neighbors.get(e.from).push([e,e.to]);neighbors.get(e.to).push([e,e.from]);
 }
 const queue=[],seen=new Set();
 for(const n of g.nodes){
   const i=hits.findIndex(h=>n.citations.some(c=>c.sourceId===h.id&&c.revision===h.revision&&c.startByte<h.endByte&&c.endByte>h.startByte));
   if(i>=0)queue.push({id:n.id,start:n.id,edges:[],score:1/(i+1)});
 }
 const out=[];
 for(let depth=0;depth<3&&queue.length&&out.length<limit;depth++){
   const batch=queue.splice(0).sort((a,b)=>b.score-a.score);
   for(const p of batch){
     if(seen.has(p.id))continue;
     seen.add(p.id);
     for(const [edge,id] of neighbors.get(p.id)){
       if(seen.has(id))continue;
       const step={id,start:p.start,edges:[...p.edges,edge.id],score:p.score*.7};
       queue.push(step);out.push(step);
     }
   }
 }
 return out.sort((a,b)=>b.score-a.score).slice(0,limit);
}
