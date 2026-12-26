import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {example,scope,policy,source,day} from '../core/examples.mjs';
import {workspace} from '../core/workspace.mjs';
import {shutdown} from '../retrieval/embeddings.mjs';
const dir=mkdtempSync(tmpdir()+'/sl5-');
const w=workspace(dir+'/reviews.db',scope,()=>({scope,allowed:true,user:'researcher',epoch:1,roles:['read','review','edit','export','audit']}));
const questions=['How many revision rounds remain?','Where did the extra allowance come from?','Which record shows consumption?','Did Mira approve more work?'];
const views=[];
try{
 example().forEach((r,i)=>w.publish(r,i));
 for(const [name,n] of [['Current review',20],['Before amendment',3],['After amendment',7],['Disputed authority',21]]){
   if(n===21)w.publish(source('restriction',['Rule stop: Studio must not consume round.'],8,21),4);
   const p={...policy,K:day(n),T:day(n)};
   const token=w.approve(p,w.status().version);
   const calls=questions.map(q=>w.ask(p,token,q,4));
   const {answer,docs,graph}=calls[0];
   const bundle=w.export(p,token);
   views.push({name,p,answer,docs,graph,bundle,queries:calls.map(({search,paths})=>({search,paths}))});
 }
 if(process.argv[2]){
   // CLI queries use the same local model and reviewed transaction.
   const p=views[0].p,t=w.approve(p,w.status().version);
   const r=w.ask(p,t,process.argv[2],4);
   console.log(JSON.stringify({suggestions:r.search,review:r.answer},null,2));
 }else{
   const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
   const js='const data='+JSON.stringify({views,questions}).replaceAll('<','\\u003c')+';\n'+read('client.js');
   process.stdout.write(read('page.html').replace('/*app*/',()=>js));
 }
}finally{shutdown();w.close();rmSync(dir,{recursive:true});}
