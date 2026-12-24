import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {canonical,policy,id,safe,requireThat as check} from './domain.mjs';
import {allocate} from './engine.mjs';

// Only fresh, synchronous local fixtures. No database location input.
export function sandbox(settings,exercise){
  policy(settings);
  const p=structuredClone(settings);
  const dir=mkdtempSync(join(import.meta.dirname,'.db-'));
  const handles=[];
  function connect(){
    const db=new DatabaseSync(join(dir,'fixture.sqlite'));
    handles.push(db);
    db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=0;
      CREATE TABLE IF NOT EXISTS events(pos INTEGER PRIMARY KEY,id TEXT UNIQUE,k TEXT UNIQUE,data TEXT);
      CREATE TABLE IF NOT EXISTS receipts(token TEXT PRIMARY KEY,start INTEGER UNIQUE,data TEXT);
      CREATE TABLE IF NOT EXISTS head(v INTEGER);
      INSERT INTO head SELECT 0 WHERE NOT EXISTS(SELECT 1 FROM head);`);
    function transaction(mode,fn){
      db.exec('BEGIN '+mode);
      try{
        const answer=fn();
        db.exec('COMMIT');
        return answer;
      }catch(e){
        if(db.isTransaction) db.exec('ROLLBACK');
        throw e;
      }
    }
    function load(){
      const {v}=db.prepare('SELECT v FROM head').get();
      const events=db.prepare('SELECT * FROM events ORDER BY pos').all();
      check(events.length===v,'CORRUPT');
      let pos=0;
      const rows=[];
      for(const r of db.prepare('SELECT * FROM receipts ORDER BY start').all()){
        const batch=JSON.parse(r.data);
        check(r.start===pos && batch.length>0,'CORRUPT');
        for(const e of batch){
          const row=events[pos++];
          check(row?.pos===pos && row.id===e.id && row.k===e.key && row.data===canonical(e),'CORRUPT');
          rows.push(e);
        }
      }
      check(pos===v,'CORRUPT');
      return {v,rows};
    }
    function read(T){
      return transaction('DEFERRED',()=>{
        const {v,rows}=load();
        return {v,projection:allocate(p,rows,T)};
      });
    }
    function append(token,expected,batch,inject=()=>{}){
      check(id(token)&&safe(expected)&&expected>=0&&Array.isArray(batch)&&batch.length,'INVALID');
      batch=structuredClone(batch);
      const data=canonical(batch);
      const result=transaction('IMMEDIATE',()=>{
        const {v,rows}=load();
        const prior=db.prepare('SELECT * FROM receipts WHERE token=?').get(token);
        if(prior){
          check(prior.data===data && prior.start===expected,'CONFLICT');
          return prior.start+batch.length;
        }
        check(v===expected,'STALE');
        const all=rows.concat(batch);
        const T=all.reduce((t,e)=>e?.at>t?e.at:t,'');
        const projected=allocate(p,all,T);
        check(projected.ok,projected.reason);
        inject('before');
        const insert=db.prepare('INSERT INTO events VALUES(?,?,?,?)');
        let pos=v;
        for(const e of batch){
          insert.run(++pos,e.id,e.key,canonical(e));
          inject('during');
        }
        db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(token,v,data);
        db.prepare('UPDATE head SET v=?').run(pos);
        inject('commit');
        return pos;
      });
      inject('ack');
      return result;
    }
    return {read,append,db};
  }
  try{return exercise(connect);}
  finally{
    for(const db of handles) if(db.isOpen) db.close();
    rmSync(dir,{recursive:true,force:true});
  }
}
