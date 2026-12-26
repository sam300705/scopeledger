import test from 'node:test';
import assert from 'node:assert/strict';
import {review} from '../review.mjs';
import {analyze,bind} from '../analysis.mjs';
import {early,late,record,originals} from '../fixtures.mjs';
test('separate visibility and exact conflicting evidence',()=>{
 const rows=originals();
 const a=review(rows,late,early),b=review(rows,late,late);
 assert.deepEqual(a,review(rows.slice(0,1),late,early));
 assert.equal(b.conflicts.length,1);
 assert.equal(b.conflicts[0].refs[0].page,1);
 assert.equal(b.conflicts[0].replacementClaim,true);
 assert.equal(b.issues[0].kind,'condition requires evidence');
 assert.equal(b.authority,false);assert.ok(!b.amounts);
 rows[1].effective=late;
 assert.equal(review(rows,early,late).links.length,0);
});
for(const [reason,rows] of [
 ['missing source',[['References absent@r1.']]],
 ['cycle',[['Replaces b@r1.'],['Replaces a@r1.']]],
 ['ambiguous replacement',[['Ana may inspect proofs.'],['Replaces a@r1.'],['Replaces a@r1.']]],
 ['unresolved text',[['Other ambiguous text.']]]
])test(reason,()=>{
 const x=review(rows.map((lines,i)=>record('abc'[i],lines)),late,late);
 assert.equal(x.status,'clarify');assert.ok(x.issues.some(y=>y.kind===reason));
});
for(const format of ['txt','pdf','docx'])test(format+' analysis grounding',()=>{
 const {document:d}=record('doc',['Section 1. Scope','1.1 Ana may return prints.',format==='pdf'?'Repeated':'Á café 🪐'],format);
 const x=analyze(d,process.env.DOCUMENT_ROOT);
 assert.equal(x.authority,false);
 for(const change of [r=>r.source.revision='other',r=>r.authority=true,r=>r.blocks[0].endByte--,
   r=>r.blocks[0].page=100,r=>r.blocks.reverse(),r=>r.blocks[1].quote='bad',
   r=>r.proposals.push({citations:[{...r.blocks[0],startByte:1}]})]){
    const y=structuredClone(x);change(y);assert.throws(()=>bind(d,y));
 }
});
