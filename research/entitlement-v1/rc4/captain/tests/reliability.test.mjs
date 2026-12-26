import test from 'node:test';
import assert from 'node:assert/strict';
import {record,early,late} from '../fixtures.mjs';
import {review,verifyDoc} from '../review.mjs';
import {concepts} from '../concepts.mjs';
import {corpus} from '../../assurance/audit.mjs';
import {retrieve} from '../rank.mjs';
import {retrieve as explore} from '../explore.mjs';
import independent from '../release/independent.json' with {type:'json'};
import diagnostic from '../release/diagnostic.json' with {type:'json'};
import rc3 from '../../assurance/rc3.json' with {type:'json'};
import rc4 from '../../assurance/rc4.json' with {type:'json'};
import {execFileSync} from 'node:child_process';
const doc=record('sample',['A 🪐','Z']).document;
test('malformed document and duplicate JSON rejection',()=>{
 for(const change of [x=>x.authority=true,x=>x.blocks[0].startByte++,x=>x.textSha256='0'.repeat(64),
   x=>x.blocks[0].page=201,x=>x.blocks[1].debug=true,x=>x.blocks=[],x=>x.text='\ud800']){
  const x=structuredClone(doc);change(x);assert.throws(()=>verifyDoc(x));
 }
 assert.equal(execFileSync('python3',['-B','-c',`from boundary import decode
try: decode(b'{"a":1,"a":2}')
except ValueError: print("blocked")`],{encoding:'utf8'}).trim(),'blocked');
});
test('controlled review rejects malformed dates and empty scope',()=>{
 assert.throws(()=>review([{document:doc,effective:'2026-02-30T00:00:00.000Z',recorded:early}],late,late));
 assert.equal(review([],early,late).status,'clarify');
 assert.equal(concepts('Must not release two rounds').negative,true);
});
test('candidate and diagnostic deterministic under 1000 seeded permutations',()=>{
 let seed=401103;
 const next=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/2**32);};
 const rows=corpus();
 for(let i=0;i<1000;i++){
   const j=next(rows.length),{query,passages}=rows[j];
   const shuffled=passages.slice();
   for(let n=shuffled.length;n>1;n--){const k=next(n);[shuffled[n-1],shuffled[k]]=[shuffled[k],shuffled[n-1]];}
   for(const [fn,data] of [[retrieve,independent.runs.successor],[explore,diagnostic]])
    assert.deepEqual(fn({query,k:3,passages:shuffled}),data.details[j].hits);
 }
});
test('exact partner results, no silent promotion',()=>{
 for(const [name,expected] of [['rc3',rc3],['frozen',rc4]]){
  const {isolated,...actual}=independent.runs[name];
  assert.equal(isolated,true);assert.deepEqual(actual,expected);
 }
 assert.equal(independent.againstRC3.accepted,false);
 assert.equal(independent.runs.successor.isolated,true);
 assert.equal(diagnostic.postExposure,true);
});
