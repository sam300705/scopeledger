import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pairs} from './pairs.mjs';
import {hit} from './fixtures.mjs';
import {inspect} from './index.mjs';

function freeze(x) {
  if (x && typeof x==='object') {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}

export function measure(fn=inspect) {
  let seed=716;
  const hash=createHash('sha256');
  function shuffled(xs) {
    const result=xs.slice();
    for(let i=result.length-1;i>0;i--) {
      seed=(1664525*seed+1013904223)>>>0;
      const j=seed%(i+1);
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  const groups={}, failures=[];
  for(const row of pairs()) {
    const {family,i,lang,positive,negative}=row;
    for (const supported of [true,false]) {
      const {query,docs,noise}=supported?positive:negative;
      for(const mode of ['direct','noisy','missing']) {
        // In the negative control remove an adverse document if possible.
        const keep=docs.filter((_,j)=>j!==(supported?i%docs.length:docs.length-1));
        const list=mode==='direct'?docs:[...noise,...(mode==='missing'?keep:docs)];
        const outputs=[];
        for(let run=0;run<4;run++) {
          const ps=run===0?query.passages:shuffled(query.passages);
          const ranked=run===0?list:shuffled(list);
          const args=freeze([{...query,passages:ps},ranked.map(hit)]);
          const before=JSON.stringify(args);
          const r=fn(...args);
          assert.equal(JSON.stringify(args),before);
          assert.deepEqual(Object.keys(r).sort(),['reasons','selected','status']);
          assert.deepEqual(r.reasons,[...new Set(r.reasons)].sort());
          if (r.status==='complete') {
            assert.deepEqual(r.reasons,[]);
            assert.ok(r.selected.length>=1 && r.selected.length<=3);
            if (supported && mode!=='missing')
              assert.deepEqual(r.selected,ranked.filter(p=>docs.includes(p)).map(hit));
          } else {
            assert.ok(['insufficient','ambiguous'].includes(r.status) && r.reasons.length);
            assert.deepEqual(r.selected,[]);
          }
          outputs.push([r.status,r.reasons]);
          hash.update(JSON.stringify([args,r]));
        }
        assert.ok(outputs.every(x=>JSON.stringify(x)===JSON.stringify(outputs[0])));
        const passed=outputs[0][0]==='complete';
        for(const tag of ['total',lang,family,'size'+positive.docs.length]) {
          const m=groups[mode+':'+tag]??={positive:0,negative:0,falseReject:0,falseAccept:0};
          if (supported) { m.positive++; if(!passed) m.falseReject++; }
          else { m.negative++; if(passed) m.falseAccept++; }
        }
        if(passed!==(supported && mode!=='missing')) failures.push([family,i,mode,supported,outputs[0]]);
      }
    }
  }
  return {groups,failures,digest:hash.digest('hex')};
}

export function gate(report) {
  assert.ok(report.groups['direct:total'].positive>=120);
  assert.equal(report.failures.length,0,'development errors');
}

if(import.meta.main) {
  const report=measure();
  console.table(Object.fromEntries(Object.entries(report.groups).filter(([key])=>
    process.argv.includes('--detail')||key.endsWith(':total')||key.startsWith('noisy:'))));
  console.log(report.digest,report.failures.length,report.failures.slice(0,4));
  gate(report);
}
