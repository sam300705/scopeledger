import {DatabaseSync} from 'node:sqlite';
import {check,id,shape,sha,passages} from '../../rc3/core/intake.mjs';
import {canonical} from '../../integration/intake.mjs';
import {instant,review,verifyDoc} from './review.mjs';
import {analyze} from './analysis.mjs';
import {explain} from './rank.mjs';
const digest=x=>sha(canonical(x));
const schema=[
 'CREATE TABLE entry(scope TEXT, n INTEGER, key TEXT, payload TEXT, previous TEXT, digest TEXT, PRIMARY KEY(scope,n), UNIQUE(scope,key)) STRICT',
 'CREATE UNIQUE INDEX identity ON entry(scope,json_extract(payload,\'$.document.id\'),json_extract(payload,\'$.document.revision\'));'+
 "CREATE TRIGGER immutable BEFORE UPDATE ON entry BEGIN SELECT RAISE(ABORT,'immutable'); END;"+
 "CREATE TRIGGER appendOnly BEFORE DELETE ON entry BEGIN SELECT RAISE(ABORT,'immutable'); END;"
];
function migrate(db){
 db.exec('PRAGMA busy_timeout=300; PRAGMA journal_mode=WAL; BEGIN IMMEDIATE');
 try{
   const v=db.prepare('PRAGMA user_version').get().user_version;
   check(v<=schema.length,'SCHEMA');
   for(let i=v;i<schema.length;i++)db.exec(schema[i]+'; PRAGMA user_version='+(i+1));
   db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
export function workspace(path,scope,read){
 check(shape(scope,'tenant project contract')&&Object.values(scope).every(id),'SCOPE');
 const s=canonical(scope);
 function guard(role){
   const a=read();
   check(a?.allowed===true&&Number.isSafeInteger(a.epoch)&&a.epoch>=0&&id(a.user)&&
     canonical(a.scope)===s&&Array.isArray(a.roles)&&a.roles.includes('read')&&a.roles.includes(role),'ACCESS');
   return digest(a);
 }
 guard('read');
 const db=new DatabaseSync(path);
 try{migrate(db);}catch(e){db.close();throw e;}
 function tx(role,fn,write=false){
   const auth=guard(role);
   db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
   try{
     const result=fn();
     check(guard(role)===auth,'ACCESS');
     db.exec('COMMIT');
     return result;
   }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function journal(){
   const entries=db.prepare('SELECT * FROM entry WHERE scope=? ORDER BY n').all(s);
   let previous='';
   return entries.map((row,i)=>{
     check(row.previous===previous&&row.n===i+1&&digest([s,row.key,row.n,row.payload,previous])===row.digest,'CORRUPT');
     previous=row.digest;
     return {...row,data:JSON.parse(row.payload)};
   });
 }
 function view(T,K,role,fn){
   instant(T);instant(K);
   return tx(role,()=>{
     const records=journal().map(x=>x.data).filter(x=>x.recorded<=K&&x.effective<=T);
     return fn(records);
   });
 }
 return {
   close:()=>db.close(),
   version:()=>tx('edit',()=>journal().length),
   append(record,key,expected,interrupt=()=>{}){
     return tx('edit',()=>{
       check(id(key)&&shape(record,'document effective recorded'),'INVALID');
       instant(record.effective);instant(record.recorded);verifyDoc(record.document);
       check(!Object.hasOwn(record.document,'authority'),'AUTHORITY');
       const rows=journal(),old=rows.find(r=>r.key===key),payload=canonical(record);
       if(old){check(old.payload===payload,'RETRY_CONFLICT');return old.n;}
       check(expected===rows.length,'STALE');
       check(rows.length<64&&Buffer.byteLength(payload)<=8388608,'LIMIT');
       check(!rows.some(({data:{document:d}})=>d.id===record.document.id&&d.revision===record.document.revision),'REVISION_CONFLICT');
       const previous=rows.at(-1)?.digest??'',n=expected+1;
       db.prepare('INSERT INTO entry VALUES(?,?,?,?,?,?)').run(s,n,key,payload,previous,digest([s,key,n,payload,previous]));
       interrupt();
       return n;
     },true);
   },
   inspect:(T,K)=>view(T,K,'read',records=>review(records,T,K)),
   evidence:(T,K)=>view(T,K,'read',records=>{
     const result=review(records,T,K);
     const analyses=records.map(({document})=>analyze(document));
     const escalations=[];
     for(const a of analyses){
       for(const group of ['sections','clauses','references','proposals','tables','warnings']){
         for(const finding of a[group])if(group==='warnings'||finding.certainty==='uncertain'){
           escalations.push({source:a.source,group,kind:finding.kind,citations:finding.citations});
         }
       }
     }
     return {review:result,analyses,escalations,authority:false,
       status:escalations.length?'clarify':result.status};
   }),
   search:(T,K,query,k=3)=>view(T,K,'read',records=>explain({query,k,passages:records.flatMap(r=>passages(r.document))})),
   history:()=>tx('edit',()=>journal().map(({n,digest,previous})=>({n,digest,previous}))),
   export:(T,K)=>view(T,K,'export',records=>{
     const sources=records.map(r=>[r.document.rawSha256,r.document.textSha256]);
     const body={v:1,T,K,sources};
     return {...body,digest:digest(body)};
   })
 };
}
