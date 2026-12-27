import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect} from './index.mjs';
import {p,q,hit} from './fixtures.mjs';
const a=p('Uma has 8 rounds effective 2026-01-01.','Base');
const b=p('Amendment adds 2 rounds to Base@v1 for Uma effective 2026-01-10.','Add');
const c=p('Uma has used 6 rounds under Add@v1 through 2026-01-20.','Use');
const noise=p('The archive closes Friday.','N');
const ask='How many rounds remain for Uma as of 2026-01-20 after amendment Add@v1?';
const run=(ps,hits=ps,text=ask)=>inspect(q(text,ps),hits.map(hit));
const complete=(...ps)=>({status:'complete',selected:ps.map(hit),reasons:[]});

test('full chain, gaps and rank order',()=>{
  const pool=[a,b,c,noise];
  assert.deepEqual(run(pool,[noise,c,a,b]),complete(c,a,b));
  for(const omitted of [a,b,c]) {
    assert.deepEqual(run(pool,pool.filter(x=>x!==omitted)),{status:'insufficient',selected:[],reasons:['OUTSIDE_SHORTLIST']});
    assert.notEqual(run(pool.filter(x=>x!==omitted)).status,'complete');
  }
});

test('one passage covers two dependencies, earlier distractor omitted',()=>{
  const x=p(a.text+'\nUma used 1 round through 2026-01-20.','More');
  assert.deepEqual(run([a,x,noise],[a,noise,x],'How many rounds remain for Uma as of 2026-01-20?'),complete(x));
  const three=p('Lea has 5 days.\nLea used 2 days.','Together');
  const grant=p('Lea has 5 days.','G'), used=p('Lea used 2 days.','U');
  assert.deepEqual(run([grant,used,three],undefined,'How many days remain for Lea?'),complete(three));
});

test('earlier view, invalid date and active replacement',()=>{
  const earlier='How many rounds are granted to Uma as of 2026-01-09?';
  assert.deepEqual(run([a,b],[a],earlier),complete(a));
  assert.deepEqual(run([a,b],[a],earlier.replace('01-09','02-30')).reasons,['INVALID_DATE']);
  const replace=p('Supersedes Base@v1 with 3 rounds for Uma effective 2026-01-11.','Add');
  assert.deepEqual(run([a,replace,c]),complete(a,replace,c));
  assert.deepEqual(run([a,replace,c],[a,c]).reasons,['OUTSIDE_SHORTLIST']);
  assert.deepEqual(run([a,replace,p(c.text.replace('Add','Base'),'U')]).reasons,['STALE_USAGE']);
});

test('unknown adverse clause, conflicting amounts and aliases outside shortlist',()=>{
  for (const s of ['Uma has 12 rounds effective 2026-01-01.', 'Uma means Alpha.\nUma means Beta.',
                   'The grant for Uma is revoked.']) {
    assert.equal(run([a,b,c,p(s,'Other')],[a,b,c]).status,'ambiguous');
  }
  assert.notEqual(run([a,p(b.text.replace('Base','base'),'Add'),c]).status,'complete');
});

test('no zero by default and no inverse rate',()=>{
  assert.deepEqual(run([a,b]).reasons,['MISSING_USAGE']);
  const zero=p(c.text.replace('6 rounds','0 rounds'),'U');
  assert.deepEqual(run([a,b,zero]),complete(a,b,zero));
});

test('chains exceeding three required hits stay held',()=>{
  const next=p('Adds 2 rounds to Add@v1 for Uma effective 2026-01-15.','Final');
  const last=p(c.text.replace('Add','Final'),'U');
  assert.deepEqual(run([a,b,next,last],undefined,ask.replace('Add','Final')).reasons,['SUPPORT_LIMIT']);
});
