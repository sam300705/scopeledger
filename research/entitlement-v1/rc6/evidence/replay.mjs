import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pairs} from './pairs.mjs';
import {inspect} from './index.mjs';

function freeze(x) {
  if (x && typeof x==='object') {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}

const hash = createHash('sha256');
let seed = 0x600d;
function shuffle(xs) {
  const out = xs.slice();
  for (let i=out.length-1;i>0;i--) {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    const j = seed%(i+1);
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

const families = new Map();
let count=0, falseAcceptance=0, falseRejection=0, classification=0, calls=0;
for (const {family,i,positive,negative,status,reason} of pairs()) {
  families.set(family,(families.get(family)??0)+1);
  count++;
  for (const [input,ok] of [[positive,true],[negative,false]]) {
    const [q,h] = input;
    const expected = ok ? {status:'complete',reasons:[]} : {status,reasons:[reason]};
    const first = inspect(...input);
    calls++;
    if (ok && first.status!=='complete') falseRejection++;
    if (!ok && first.status==='complete') falseAcceptance++;
    if (JSON.stringify(first)!==JSON.stringify(expected)) {
      classification++;
      console.error({family,i,ok,first,expected});
    }
    hash.update(JSON.stringify({family,i,ok,input,first})+'\n');
    for (let run=0;run<6;run++) {
      const shuffled = run===0 ? structuredClone(input) : [
        {...q,passages:run===1?q.passages.toReversed():shuffle(q.passages)},
        run===1?h.toReversed():shuffle(h)
      ];
      const copy = structuredClone(shuffled);
      if (run%2) freeze(shuffled);
      assert.deepEqual(inspect(...shuffled),first);
      assert.deepEqual(shuffled,copy);
      calls++;
    }
  }
}
console.log({pairs:count,families:families.size,positive:count,negative:count,calls,
  falseAcceptance,falseRejection,classification,sha256:hash.digest('hex')});
assert.ok(count>=60 && families.size>=6);
assert.equal(falseAcceptance+falseRejection+classification,0);
