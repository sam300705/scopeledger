import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest,eligible} from '../pipeline/local.mjs';

export const hash=x=>digest(JSON.stringify(x));
export const rate=(n,d)=>d?n/d:null;
export const warning='SIMULATED references • public diagnostics only • manual review required';
export function verify(files){
  for(const file of ['research/reasoning/FROZEN','research/reasoning/RULES',...files]){
    for(const line of readFileSync(file,'utf8').trim().split('\n')){
      const [expected,path]=line.split('  ');
      assert.equal(digest(readFileSync(path)),expected,path);
    }
  }
}
export function check(p,expected,citations){
  assert.equal(hash(p),expected,'changed projection');
  assert(eligible(p));
  assert.deepEqual(Object.keys(p).sort(),
    'schema language request action start end T K contract obligation period unit demand rule evidence'.split(' ').sort());
  const seen=new Set();
  for(const c of citations){
    const e=p.evidence.find(x=>x.id===c.id);
    assert(e&&!seen.has(c.id)&&['support','oppose'].includes(c.side),'unscoped or duplicate citation');
    seen.add(c.id);
    assert(Number.isInteger(c.start)&&Number.isInteger(c.end)&&c.start>=0&&c.start<c.end&&c.end<=[...e.text].length);
    assert.equal([...e.text].slice(c.start,c.end).join(''),c.quote);
  }
}

export function inspect(expected,emitted,hits){
  const signed=(a,b)=>a.id===b.id&&a.side===b.side;
  const retrieved=hits.slice(0,6).map(h=>h.id);
  const misses=[];
  let unsigned=0,correct=0,exact=0;
  for(const x of expected){
    const c=emitted.find(y=>y.id===x.id);
    if(c)unsigned++;
    if(c&&signed(x,c)){
      correct++;
      if(c.start===x.start&&c.end===x.end&&c.quote===x.quote)exact++;
    }else misses.push({id:x.id,side:x.side,rank:retrieved.indexOf(x.id)+1||null,
      failure:c?'polarity':retrieved.includes(x.id)?'selection':'retrieval'});
  }
  return {expected:expected.length,emitted:emitted.length,unsigned,correct,exact,
    contraryMisses:misses.filter(m=>m.side==='oppose').length,misses};
}
