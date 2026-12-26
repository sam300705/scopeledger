import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ingest,invoke,locate,passages,sha} from '../core/intake.mjs';
for(const format of ['txt','pdf','docx']) test(format+' provenance',()=>{
 const x=JSON.parse(execFileSync('python3',['-B','ingestion/fixtures.py',format]));
 const d=ingest(x);
 assert.equal(d.ok,true,JSON.stringify(d));
 assert.deepEqual(ingest(x),d);
 for(const p of passages(d))assert.equal(locate(d,p).quote,p.text);
 if(format==='pdf')assert.deepEqual(d.blocks.map(b=>b.page),[1,3,4,5]);
 if(format==='txt')assert.throws(()=>locate(d,{...passages(d)[0],endByte:3}));
 for(const edit of [v=>v.textSha256='0',v=>v.rawSha256='0',v=>v.blocks[0].endByte++,v=>v.blocks.reverse(),v=>v.extra=1]){
  const v=structuredClone(d);edit(v);assert.equal(ingest(x,()=>v).ok,false);
 }
});
test('local double and withheld failures',()=>{
 const x={v:1,id:'t',revision:'r1',format:'txt',base64:'QQ=='};
 const fake=()=>({v:1,id:'t',revision:'r1',ok:true,text:'A',textSha256:sha('A'),rawSha256:sha('A'),
  blocks:[{index:0,page:null,startByte:0,endByte:1,text:'A'}]});
 assert.ok(ingest(x,fake).ok);
 for(const f of [()=>{throw Error('private')},()=>null,()=>({...fake(),text:'B'}),s=>invoke(s,undefined,1)])
  assert.deepEqual(ingest(x,f),{v:1,ok:false,reason:'INVALID'});
});
