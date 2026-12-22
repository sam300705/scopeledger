import test from 'node:test';
import assert from 'node:assert/strict';
import {link,account} from '../research/linked/links.mjs';
import {fresh,build,groups} from '../research/linked/fixtures.mjs';
import {hash} from '../research/challenge/check.mjs';

function evaluate(p,ranked=p.evidence,options){
  const g=link(p,ranked,hash(p),options);
  return {g,r:account(p,g,g.expanded,{reason:'baseline'})};
}
function change(...lines){
  const p=structuredClone(fresh[0].p);
  p.evidence=[p.evidence[0],...lines.map((text,i)=>({...p.evidence[0],text,id:'event'+i}))];
  return p;
}
test('bidirectional links, unrelated distractor, release and partial quantity',()=>{
  const p=fresh[1].p;
  for(const start of p.evidence.slice(0,2)){
    const {g,r}=evaluate(p,[start]);
    assert.equal(g.expanded.length,2);
    assert.equal(g.edges.length,1);
    assert.equal(r.arithmetic.held,1);
    assert.equal(r.covered,3);
    assert.equal(r.excess,0);
    for(const n of g.nodes){
      const text=p.evidence.find(e=>e.id===n.id).text;
      assert.equal([...text].slice(n.start,n.end).join(''),n.key);
    }
  }
});
test('conversion counts once, reversal only restores one, indexed order independent',()=>{
  const p=fresh[3].p;
  const {r,g}=evaluate(p,[p.evidence[0]]);
  assert.deepEqual(r.arithmetic,{allowance:4,used:2,held:0,net:2});
  const rev={...p,evidence:[...p.evidence].reverse()};
  assert.notEqual(g.input,hash(rev));
  assert.deepEqual(evaluate(rev,[p.evidence[0]]),{g:{...g,input:hash(rev)},r});
  for(const opt of [{depth:1},{limit:2}]){
    const x=evaluate(p,[p.evidence[0]],opt);
    assert(x.g.truncated&&x.r.reason);
  }
  assert(evaluate(p,[]).r.reason);
});
test('cycles, orphan, spoofed note, excess, wrong type, repeated use and unsupported authority',()=>{
  const bad=[
    ['Signed C70 converts 1 from C70.'],['Signed R3 releases 1 from H999.'],
    ['Signed R1 releases 3 from H21.'],['Signed R2 releases 1 from C92.'],
    ['Signed R1 releases 1 from H21.','Signed R2 releases 1 from H21.'],
    ['Signed R3 releases 1 from H21. Actually provisional.'],['Unsigned R3 releases 1 from H21.'],
    ['Signed R1 releases 1 from H21.','Signed R1 releases 1 from H21.'],
    ['Signed A12 adds 9007199254740993 to S41.'],['Signed R4 releases 1 from H21.','Signed C2 converts 1 from H21.']
  ];
  for(const lines of bad)assert(evaluate(change(...lines)).r.reason,lines.join(' '));
});
test('scope digest, unit, language and parent time checks',()=>{
  const p=fresh[1].p;
  for(const field of ['contract','unit','language','period'])assert.throws(()=>link({...p,[field]:'other'},[],hash(p)));
  assert.throws(()=>link(p,[fresh[3].p.evidence[0]],hash(p)));
  const q=structuredClone(p);
  q.evidence[0].recorded=q.K;
  q.evidence[1].recorded=q.evidence[1].effective;
  assert(evaluate(q).r.reason);
  assert(evaluate({...p,unit:'page'}).r.reason);
});
test('known future and effective but unrecorded edits cannot change visible traces',()=>{
  for(const i of [0,1]){
    const edit=structuredClone(groups[i]);
    edit[3][i+1][2]='Signed R11 releases 2 from H21.';
    const p=build(edit,i)[0].p;
    assert.deepEqual(p,fresh[2*i].p);
    assert.deepEqual(evaluate(p),evaluate(fresh[2*i].p));
  }
});
test('signed amendment and invariant delivery note',()=>{
  assert.equal(evaluate(fresh[4].p).r.covered,3);
  assert.equal(evaluate(fresh[5].p).r.covered,3);
  assert.equal(evaluate(change('Delivery pending acceptance.')).r.covered,2);
});
