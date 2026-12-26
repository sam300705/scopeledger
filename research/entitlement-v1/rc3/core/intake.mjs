import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
export const sha=x=>createHash('sha256').update(x).digest('hex');
export const id=s=>typeof s==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(s);
export const shape=(o,keys)=>o && Object.getPrototypeOf(o)===Object.prototype &&
 Object.keys(o).sort().join(' ')===keys.split(' ').sort().join(' ') &&
 keys.split(' ').every(k=>Object.hasOwn(o,k));
export function check(ok,message='INVALID'){if(!ok) throw new TypeError(message);}
const worker=fileURLToPath(new URL('../ingestion/ingest.py',import.meta.url));
export function invoke(input,script=worker,timeout=15000){
  const result=spawnSync('python3',['-B',script],{input,timeout,maxBuffer:16*1024*1024,killSignal:'SIGKILL'});
  check(result.status===0&&!result.error&&!result.stderr.length,'WORKER');
  const line=new TextDecoder('utf8',{fatal:true}).decode(result.stdout);
  check(line.endsWith('\n')&&!line.slice(0,-1).includes('\n'));
  return JSON.parse(line);
}
export function validate(x,d){
  check(shape(x,'v id revision format base64')&&x.v===1&&id(x.id)&&id(x.revision)&&typeof x.base64==='string');
  check(x.base64.length<=6990508,'LIMIT');
  const raw=Buffer.from(x.base64,'base64');
  check(raw.length<=5242880,'LIMIT');
  check(raw.toString('base64')===x.base64);
  check(['txt','pdf','docx'].includes(x.format),'UNSUPPORTED');
  check(d.v===1 && d.ok===true && shape(d,'v ok id revision rawSha256 textSha256 text blocks'));
  check(d.id===x.id&&d.revision===x.revision&&sha(raw)===d.rawSha256);
  check(typeof d.text==='string'&&d.text.isWellFormed()&&!d.text.includes('\r')&&
    Buffer.byteLength(d.text)<=1048576&&sha(d.text)===d.textSha256);
  check(Array.isArray(d.blocks)&&d.blocks.length>0&&d.blocks.length<=10000);
  let offset=0,page=0;
  for(const [i,b] of d.blocks.entries()){
    check(shape(b,'index page startByte endByte text')&&b.index===i&&b.startByte===offset);
    check(typeof b.text==='string'&&b.text.isWellFormed()&&/[^\p{White_Space}\u001c-\u001f]/u.test(b.text));
    offset+=Buffer.byteLength(b.text);
    check(b.endByte===offset++);
    if(x.format==='pdf'){
      check(Number.isInteger(b.page)&&b.page>page&&b.page<=200);
      page=b.page;
    }else check(b.page===null);
  }
  check(d.blocks.map(b=>b.text).join('\n')===d.text);
  if(x.format==='txt'){
    const lines=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(raw).split(/\r\n?|\n/).filter(s=>/[^\p{White_Space}\u001c-\u001f]/u.test(s));
    check(lines.length===d.blocks.length&&lines.every((s,i)=>s===d.blocks[i].text));
  }
  return d;
}
export function ingest(x,run=invoke){
  try{
    const wire=JSON.stringify(x);
    check(Buffer.byteLength(wire)<=8388608,'LIMIT');
    const d=run(wire);
    if(shape(d,'v ok reason')&&d.v===1&&d.ok===false&&['EMPTY','UNSUPPORTED','INVALID','LIMIT'].includes(d.reason))return d;
    return validate(x,d);
  }catch(e){return {v:1,ok:false,reason:['LIMIT','UNSUPPORTED'].includes(e.message)?e.message:'INVALID'};}
}
export const passages=d=>d.blocks.map(({startByte,endByte,text})=>({id:d.id,revision:d.revision,startByte,endByte,text}));
export function locate(d,hit){
  check(hit.id===d.id&&hit.revision===d.revision);
  const {startByte:a,endByte:b}=hit;
  const block=d.blocks.find(r=>r.startByte<=a&&b<=r.endByte);
  check(block&&Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a<b);
  const quote=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(Buffer.from(d.text).subarray(a,b));
  return {...hit,quote,page:block.page,index:block.index};
}
