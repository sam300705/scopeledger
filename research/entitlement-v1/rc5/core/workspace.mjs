import {DatabaseSync} from 'node:sqlite';
import {Worker} from 'node:worker_threads';
import {open} from '../../rc3/core/store.mjs';
import {check,id,passages,sha} from '../../rc3/core/intake.mjs';
import {canonical} from '../../integration/intake.mjs';
import {engine} from '../retrieval/index.mjs';
import {resolve,policyKey,verifyAnswer} from './resolve.mjs';
import {graph,paths} from './graph.mjs';

function migrate(path){
 const db=new DatabaseSync(path);
 try{
  db.exec(`BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS rc5_schema(version INTEGER PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS rc5_log(seq INTEGER PRIMARY KEY,s TEXT,version INTEGER,op TEXT);
    CREATE TRIGGER IF NOT EXISTS rc5_publish AFTER INSERT ON inventory BEGIN
      INSERT INTO rc5_log(s,version,op) VALUES(new.s,new.n,'publish'); END;
    CREATE TRIGGER IF NOT EXISTS rc5_update AFTER UPDATE ON inventory BEGIN
      INSERT INTO rc5_log(s,version,op) VALUES(new.s,new.n,'change'); END;
    CREATE TRIGGER IF NOT EXISTS rc5_approve AFTER INSERT ON review BEGIN
      INSERT INTO rc5_log(s,version,op) SELECT new.s,n,'review' FROM inventory WHERE s=new.s; END;
    INSERT OR IGNORE INTO rc5_schema VALUES(1); COMMIT;`);
  check(db.prepare('SELECT max(version) AS v FROM rc5_schema').get().v===1,'SCHEMA');
  return db;
 }catch(e){db.close();throw e;}
}
export function workspace(path,scope,read){
 scope={...scope};
 const s=JSON.stringify([scope.tenant,scope.project,scope.contract]);
 let cache,identity,closed=false;
 function guard(role='read'){
  const a=read();
  check(!closed&&id(a.user)&&a.allowed===true&&a.roles.includes(role)&&a.roles.includes('read')&&
    canonical(a.scope)===canonical(scope)&&Number.isSafeInteger(a.epoch)&&a.epoch>=0,'ACCESS');
  return sha(canonical(a));
 }
 guard();
 let role='read',stamp;
 const db=open(path,scope,()=>{
   check(guard(role)===stamp,'ACCESS');
   return {...scope,allowed:true,editor:role!=='read',epoch:0};
 });
 let log;
 try{log=migrate(path);}catch(e){db.close();throw e;}
 function call(permission,fn){
   role=permission;stamp=guard(role);
   if(identity!==stamp){cache?.clear();cache=engine(stamp);identity=stamp;}
   try{return fn();}finally{role='read';}
 }
 const bind=p=>{check(p.ledger===scope.contract,'SCOPE');return [p.T,p.K,policyKey(p)];};
 const publish=({wire,e,r},n,inject)=>call('edit',()=>{
   const result=db.publish(wire,e,r,n,inject);cache.clear();return result;
 });
 return {
   publish,
   async background(row,n){
     const before=guard('edit'),data=structuredClone(row);
     const parsed=await new Promise((ok,fail)=>{
       const worker=new Worker(new URL('./background.mjs',import.meta.url),{workerData:data.wire,execArgv:[]});
       worker.once('error',fail);worker.once('message',ok);
       worker.once('exit',code=>{if(code)fail(Error('WORKER'));});
     });
     check(before===guard('edit'),'ACCESS');
     check(parsed.ok,'INVALID');
     return publish(data,n);
   },
   status:()=>call('edit',()=>db.status()),
   approve:(p,n)=>call('review',()=>db.approve(...bind(p),n)),
   ask:(p,token,query,demand)=>call('read',()=>db.view(...bind(p),token,(docs,records)=>{
     const answer=resolve(records,p,demand);
     check(verifyAnswer(records,p,demand,answer),'UNSUPPORTED');
     const g=graph(records,p.T,p.K);
     const search=cache.search({query,passages:docs.flatMap(passages),k:3});
     return {docs,answer,search,graph:g,paths:paths(g,search.rows.map(r=>r.hit))};
   })),
   audit:()=>call('audit',()=>{
     const rows=log.prepare('SELECT version,op FROM rc5_log WHERE s=? ORDER BY seq').all(s);
     check(stamp===guard('audit'),'ACCESS');return rows;
   }),
   export:(p,t)=>call('export',()=>db.export(...bind(p),t)),
   close(){closed=true;cache?.clear();db.close();log.close();}
 };
}
