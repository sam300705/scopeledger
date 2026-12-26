import {canonical} from '../../integration/intake.mjs';
import {DatabaseSync} from 'node:sqlite';
import {check,id,shape,sha,ingest,validate,passages} from './intake.mjs';
const json=JSON.stringify;
const time=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t;
const schema=`
CREATE TABLE inventory(s TEXT PRIMARY KEY,n INTEGER NOT NULL);
CREATE TABLE original(s TEXT,k TEXT,wire TEXT,PRIMARY KEY(s,k));
CREATE TABLE parsed(s TEXT,k TEXT,doc TEXT,e TEXT,r TEXT,PRIMARY KEY(s,k),FOREIGN KEY(s,k) REFERENCES original);
CREATE TABLE queue(s TEXT,k TEXT,reason TEXT,PRIMARY KEY(s,k));
CREATE TABLE review(s TEXT PRIMARY KEY,token TEXT);
PRAGMA user_version=1;`;
export function open(path,scope,read){
 check(shape(scope,'tenant project contract')&&Object.values(scope).every(id));
 scope={...scope};
 const s=json([scope.tenant,scope.project,scope.contract]);
 const db=new DatabaseSync(path);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const one=(sql,...args)=>db.prepare(sql).get(...args);
 const many=(sql,...args)=>db.prepare(sql).all(...args);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=200; PRAGMA journal_mode=WAL');
 const v=one('PRAGMA user_version').user_version;
 if(!v)db.exec('BEGIN IMMEDIATE;'+schema+'COMMIT');
 else if(v!==1){db.close();throw Error('SCHEMA');}
 function guard(write){
   const a=read();
   check(a?.allowed===true&&a.tenant===scope.tenant&&a.project===scope.project&&a.contract===scope.contract&&
     json([a.tenant,a.project,a.contract])===s&&Number.isSafeInteger(a.epoch)&&a.epoch>=0&&(!write||a.editor===true),'ACCESS');
   return a.epoch;
 }
 function tx(write,fn){
   const epoch=guard(write);
   db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
   try{
     const n=one('SELECT n FROM inventory WHERE s=?',s)?.n??0;
     const value=fn(n);
     check(guard(write)===epoch,'ACCESS');
     db.exec('COMMIT');
     return value;
   }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function slice(T,K){
   check(time(T)&&time(K));
   return many('SELECT wire,doc,e,r FROM parsed JOIN original USING(s,k) WHERE s=? AND e<=? AND r<=? ORDER BY k',s,T,K)
    .map(({wire,doc,e,r})=>({d:validate(JSON.parse(wire),JSON.parse(doc)),e,r}));
 }
 const pending=()=>many('SELECT reason FROM queue WHERE s=? ORDER BY k',s).map(({reason})=>({reason}));
 function snapshot(T,K,policy,n){
   check(id(policy));
   const records=slice(T,K);
   check(records.length&&!pending().length,'INCOMPLETE');
   const token=sha(json([s,n,T,K,policy,records]));
   return {token,records};
 }
 return {
   close:()=>db.close(),
   status:()=>tx(false,n=>{guard(true);return {version:n,pending:pending()};}),
   publish(x,e,r,expected,interrupt=()=>{}){
     const epoch=guard(true);
     check(time(e)&&time(r));
     const wire=canonical(x),d=ingest(JSON.parse(wire));
     check(guard(true)===epoch,'ACCESS');
     return tx(true,n=>{
       const k=json([x.id,x.revision]);
       check(id(x.id)&&id(x.revision));
       const old=one('SELECT doc,e,r,wire FROM parsed JOIN original USING(s,k) WHERE s=? AND k=?',s,k);
       if(old){
         check(d.ok&&old.wire===wire&&old.e===e&&old.r===r&&old.doc===json(d),'CONFLICT');
         return n;
       }
       check(n===expected,'STALE');
       if(!d.ok)run('INSERT OR REPLACE INTO queue VALUES (?,?,?)',s,k,d.reason);
       else{
         run('INSERT INTO original VALUES (?,?,?)',s,k,wire);
         interrupt();
         run('INSERT INTO parsed VALUES (?,?,?,?,?)',s,k,json(d),e,r);
         run('DELETE FROM queue WHERE s=? AND k=?',s,k);
       }
       run('DELETE FROM review WHERE s=?',s);
       run('INSERT OR REPLACE INTO inventory VALUES (?,?)',s,n+1);
       return n+1;
     });
   },
   approve(T,K,policy,expected){
     return tx(true,n=>{
       check(expected===n,'STALE');
       const {token}=snapshot(T,K,policy,n);
       run('INSERT OR REPLACE INTO review VALUES (?,?)',s,token);
       return token;
     });
   },
   view(T,K,policy,token,render=docs=>docs){
     return tx(false,n=>{
       const snap=snapshot(T,K,policy,n);
       check(snap.token===token&&one('SELECT token FROM review WHERE s=?',s)?.token===token,'STALE');
       return render(snap.records.map(x=>x.d),snap.records,JSON.parse(s));
     });
   },
   search(T,K,policy,token,retrieve,query,k=3){
     return this.view(T,K,policy,token,docs=>retrieve({passages:docs.flatMap(passages),query,k}));
   },
   export(T,K,policy,token){
     return this.view(T,K,policy,token,docs=>{
       const body={v:1,token,T,K,policy,hashes:docs.map(d=>[d.rawSha256,d.textSha256])};
       return {...body,digest:sha(json(body))};
     });
   },
   reset(expected){
     return tx(true,n=>{
       check(n===expected,'STALE');
       for(const table of ['review','queue','parsed','original'])run('DELETE FROM '+table+' WHERE s=?',s);
       run('INSERT OR REPLACE INTO inventory VALUES (?,?)',s,n+1);
       return n+1;
     });
   }
 };
}
