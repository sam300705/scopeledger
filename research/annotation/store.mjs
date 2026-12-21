import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {mkdirSync,lstatSync,readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {cases,packet,validate} from './schema.mjs';
import {agreement} from './agreement.mjs';

export const warning='SIMULATED — NOT INDEPENDENT HUMAN EVIDENCE';
export const hash=value=>createHash('sha256').update(value).digest('hex');
export function directory(root){
  mkdirSync(root,{recursive:true,mode:0o700});
  assert(lstatSync(root).isDirectory(),'Use a private local directory');
}
export function read(file){
  const stat=lstatSync(file);
  assert(stat.isFile()&&stat.size<=262144,'Expected a regular local file up to 256 KiB');
  return readFileSync(file,'utf8');
}
export function save(file,text){
  writeFileSync(file,text,{flag:'wx',mode:0o600});
}
function location(root,id,slot){
  assert(cases.some(c=>c.id===id)&&['A','B','J'].includes(slot),'Unknown case or slot');
  return join(root,id+'-'+slot+'.json');
}
function parents(root,id,slot){
  return slot==='J'?['A','B'].map(s=>locked(root,id,s).digest):[];
}
export function locked(root,id,slot){
  const raw=read(location(root,id,slot));
  const {record,digest}=JSON.parse(raw);
  assert.equal(hash(JSON.stringify(record)),digest,'Changed record');
  assert.deepEqual(record.parents,parents(root,id,slot),'First pass changed');
  const response=validate(packet(id,slot),JSON.parse(record.original));
  return {response,digest};
}
export function opinions(root,id){
  return {A:locked(root,id,'A').response,B:locked(root,id,'B').response};
}
export function collect(root,id,slot,original,simulated=false){
  const file=location(root,id,slot);
  assert(typeof original==='string'&&Buffer.byteLength(original)<=65536,'Expected a small JSON submission');
  const expected=packet(id,slot);
  validate(expected,JSON.parse(original));
  const record={mode:simulated?warning:'PUBLIC REHEARSAL',original,parents:parents(root,id,slot),
    collectedAt:simulated?null:new Date().toISOString()};
  directory(root);
  save(file,JSON.stringify({record,digest:hash(JSON.stringify(record))}));
  return file;
}
export function summary(root){
  const rows=cases.map(({id,family})=>{
    const lookup=slot=>{
      try{return locked(root,id,slot).response}
      catch(error){return error.code==='ENOENT'?null:'invalid'}
    };
    return {id,family,A:lookup('A'),B:lookup('B')};
  });
  return agreement(rows);
}

// Optional corrections are separate snapshots. Never reinterpret the original
// as revised, and never use an addendum for first-pass agreement.
export function addendum(root,id,slot,original,number){
  const initial=locked(root,id,slot);
  assert(Number.isInteger(number)&&number>=2&&number<=100,'Use revision 2–100');
  assert(typeof original==='string'&&Buffer.byteLength(original)<=65536);
  validate(packet(id,slot),JSON.parse(original));
  const path=n=>join(root,id+'-'+slot+'-r'+n+'.json');
  let previous=initial.digest;
  for(let n=2;n<number;n++){
    const {record,digest}=JSON.parse(read(path(n)));
    assert(record.previous===previous&&record.number===n&&digest===hash(JSON.stringify(record)));
    previous=digest;
  }
  const record={number,original,previous,collectedAt:new Date().toISOString()};
  save(path(number),JSON.stringify({record,digest:hash(JSON.stringify(record))}));
  return path(number);
}
