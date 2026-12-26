import {readFileSync} from 'node:fs';
import {open} from '../core/store.mjs';
import {id,shape,check,ingest} from '../core/intake.mjs';
import {binding,decide} from '../core/decision.mjs';
import {config,scope,start,later,terms,input} from './examples.mjs';
import vectors from '../../rc2/retrieval/terms.json' with {type:'json'};
const models=[];
for(const [name,format,supplement,K,project=scope.project,revision='r1'] of [
 ['Atlas · Original agreement','pdf',false,later],
 ['Atlas · Earlier knowledge','docx',true,'2026-03-17T00:00:00.000Z'],
 ['Atlas · Conflicting supplement','docx',true,later],
 ['Atlas · Revision 2','txt',false,later,'Atlas','r2'],
 ['Beacon · Text review','txt',false,later,'Beacon','r1']
]){
 const context={...scope,project};
 const db=open(':memory:',context,()=>({...context,epoch:1,allowed:true,editor:true}));
 const cfg={...config,K,scope:{...config.scope,project,revision},policy:{...config.policy,revision}},policy=binding(cfg);
 try{
   const lines=terms.map(t=>revision==='r2'?t.replace('grant 8','grant 10'):project==='Beacon'?t.replace('grant 8','grant 6'):t);
   db.publish({...input(lines,format),revision},start,start,0);
   if(supplement)db.publish(input(['Supplements terms.','Deny R consume 3 rounds.'],'txt','supplement'),start,later,1);
   const token=db.approve(cfg.T,K,policy,db.status().version);
   const docs=db.view(cfg.T,K,policy,token);
   const reviewed=decide(db,cfg,token,5);
   check(reviewed.decision.outcome===(supplement&&K===later?'clarify':'review'));
   models.push({name,project,revision,K,format,docs,...reviewed,bundle:db.export(cfg.T,K,policy,token)});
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
