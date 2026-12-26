import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {check} from '../../rc3/core/intake.mjs';
import {verifyDoc} from './review.mjs';
export function bind(d,out){
 verifyDoc(d);
 check(out?.version==='rc4.document.1'&&out.ok===true&&out.authority===false,'ANALYSIS');
 for(const k of ['id','revision','textSha256','rawSha256'])check(out.source[k]===d[k],'STALE');
 const raw=Buffer.from(d.text);
 function verify(c){
   const b=d.blocks[c.block];
   check(Number.isInteger(c.block)&&b&&b.page===c.page&&Number.isSafeInteger(c.startByte)&&Number.isSafeInteger(c.endByte)&&
    c.startByte>=b.startByte&&c.endByte<=b.endByte&&c.startByte<c.endByte&&c.quote.isWellFormed()&&
    raw.subarray(c.startByte,c.endByte).equals(Buffer.from(c.quote)),'CITATION');
 }
 check(out.blocks.length===d.blocks.length);
 out.blocks.forEach((c,i)=>{verify(c);check(c.block===i&&c.quote===d.blocks[i].text);});
 for(const group of ['sections','clauses','references','proposals','tables','warnings']){
   for(const row of out[group]){check(row.citations.length>0);row.citations.forEach(verify);}
 }
 return structuredClone(out);
}
export function analyze(d,root=fileURLToPath(new URL('../document/',import.meta.url))){
 verifyDoc(d);
 const result=spawnSync('python3',['-B',fileURLToPath(new URL('boundary.py',import.meta.url)),root],
  {input:JSON.stringify(d),timeout:12000,maxBuffer:16777216,killSignal:'SIGKILL'});
 check(result.status===0&&!result.error&&!result.stderr.length,'WORKER');
 return bind(d,JSON.parse(result.stdout));
}
