import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verify,hash} from '../research/challenge/check.mjs';
import {link,account} from '../research/linked/links.mjs';
import {fresh} from '../research/linked/fixtures.mjs';
import {challenges} from '../research/challenge/audit.mjs';
const read=n=>JSON.parse(readFileSync('docs/research-v2/GOAL-'+n+'-SIMULATED.json'));
const previous=read(13),current=read(14);
test('verified baselines, cohort identities and exactly matched decision totals',()=>{
  verify(['research/linked/FROZEN','research/linked/G13','research/linked/G14']);
  for(const [cohort,n] of [['legacy',12],['challenge',10],['fresh',16]]){
    const {arms,diagnostics}=current[cohort];
    assert.deepEqual(previous[cohort].diagnostics,diagnostics);
    for(const [code,r] of Object.entries(previous[cohort].arms))assert.deepEqual(r,arms[code]);
    for(const r of Object.values(arms)){
      assert.equal(r.scheduled,n);
      assert.equal(r.accepted+r.refusals+r.invalid+r.missing,n);
      assert.equal(r.rows.filter(row=>row.pred?.label===row.ref.label).length,r.correct);
      assert.deepEqual(r.rows.map(x=>x.id),diagnostics.rows.map(x=>x.id));
      assert.equal(r.signed.hits,r.rows.reduce((s,row)=>s+row.citations.filter(c=>
        row.ref.citations.some(f=>f.id===c.id&&f.side===c.side)).length,0));
    }
  }
});
test('release is retrieved, unsigned record never authorizes extra allocation',()=>{
  const {arms,diagnostics}=current.challenge;
  const row=diagnostics.rows.find(r=>r.id==='q02');
  assert.equal(row.after-row.before,1);
  assert.equal(row.graph.edges[0].authorized,false);
  assert.equal(arms.integrated.rows.find(r=>r.id==='q02').pred,null);
  assert.equal(arms.integrated.units.pickup.deferredCovered,3);
  assert.equal(arms.integrated.units.page.wrongfulUnitsAnswered.count,0);
  assert.equal(arms.A11.units.page.wrongfulUnitsAnswered.count,2);
});
test('declined requests stay distinct from class matches',()=>{
  const r=current.fresh.arms.integrated;
  assert.deepEqual(r.honored,['n51','n71']);
  assert(r.rows.filter(x=>x.ref.label==='REFUSE').every(x=>!x.correct&&!x.pred));
  assert.equal(r.refusals,2);
  assert.equal(r.uncertain,1);
});
test('oversized context, unknown metadata, duplicate revision and stale graph fail closed',()=>{
  const {p}=fresh[0];
  const g=link(p,p.evidence,hash(p));
  const changed={...p,contract:'An unrelated project with the same booking'};
  assert.throws(()=>account(changed,g,g.expanded,{}));
  for(const extra of [{private:true},{version:2},{role:'J'}]){
    const corrupt=structuredClone(p);
    Object.assign(corrupt.evidence[0],extra);
    assert.throws(()=>link(corrupt,[],hash(corrupt)));
  }
  const large={...p,evidence:[{...p.evidence[0],text:'X'.repeat(4097)}]};
  assert(link(large,[],hash(large)).truncated);
  const dup={...p,evidence:[...p.evidence,p.evidence[0]]};
  assert.throws(()=>link(dup,[],hash(dup)));
});
test('Unicode identifier span points to the exact booking and no borrowed source can join',()=>{
  const p=structuredClone(challenges[0].p);
  p.evidence[1].text='🎧 '+p.evidence[1].text;
  const g=link(p,p.evidence,hash(p));
  assert.equal(g.nodes.length,2);
  for(const node of g.nodes)assert.equal([...p.evidence[1].text].slice(node.start,node.end).join(''),node.key);
  assert.throws(()=>link(p,fresh[0].p.evidence,hash(p)));
});
