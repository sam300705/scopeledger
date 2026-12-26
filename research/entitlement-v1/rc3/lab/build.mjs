import {readFileSync} from 'node:fs';
import {open} from '../core/store.mjs';
import {id,shape,check,ingest} from '../core/intake.mjs';
import {binding,decide} from '../core/decision.mjs';
import {config,scope,start,later,terms,input} from './examples.mjs';
import vectors from '../../rc2/retrieval/terms.json' with {type:'json'};
const models=[];
for(const [name,format,revision,K] of [
 ['Atlas · Original agreement','pdf',false,later],
 ['Atlas · Earlier knowledge','docx',true,'2026-03-17T00:00:00.000Z'],
 ['Atlas · Conflicting supplement','docx',true,later],
 ['Atlas · Text review','txt',false,later]
]){
 const db=open(':memory:',scope,()=>({...scope,epoch:1,allowed:true,editor:true}));
 const cfg={...config,K},policy=binding(cfg);
 try{
   db.publish(input(terms,format),start,start,0);
   if(revision)db.publish(input(['Supplements terms.','Deny R consume 3 rounds.'],'txt','supplement'),start,later,1);
   const token=db.approve(cfg.T,K,policy,db.status().version);
   const docs=db.view(cfg.T,K,policy,token);
   const reviewed=decide(db,cfg,token,5);
   check(reviewed.decision.outcome===(revision&&K===later?'clarify':'review'));
   models.push({name,K,format,docs,...reviewed,bundle:db.export(cfg.T,K,policy,token)});
 }finally{db.close();}
}
const empty=ingest(input([]));
const file=f=>readFileSync(new URL(f,import.meta.url),'utf8');
// Bundle the pinned pure ranking implementation and its exact validators offline.
const ranking=file('../retrieval/index.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const script=[
 'const Buffer={byteLength:s=>new TextEncoder().encode(s).length};',
 'const models='+JSON.stringify(models)+', failed='+JSON.stringify(empty)+',vectors='+JSON.stringify(vectors)+';',
 'const id='+id.toString()+',shape='+shape.toString()+';',check.toString(),ranking,file('client.js')
].join('\n').replace(/<\/script/gi,'<\\/script');
process.stdout.write(file('shell.html').replace('/*style*/',()=>file('theme.css')).replace('/*client*/',()=>script));
