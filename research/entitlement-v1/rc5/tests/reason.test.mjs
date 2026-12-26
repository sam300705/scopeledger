import test from 'node:test';
import assert from 'node:assert/strict';
import {ingest} from '../../rc3/core/intake.mjs';
import {resolve,verifyAnswer} from '../core/resolve.mjs';
import {example,policy,source} from '../core/examples.mjs';
const rows=xs=>xs.map(({wire,e,r})=>({d:ingest(wire),e,r}));
const base=rows(example());
test('8 + 2 - 7 with no email grant and tamper check',()=>{
 const a=resolve(base,policy,4);
 assert.deepEqual(a.amounts,{available:3,covered:3,excess:1,demand:4});
 assert.equal(a.warnings.length,2);
 assert.ok(verifyAnswer(base,policy,4,a));a.amounts.excess=0;
 assert.ok(!verifyAnswer(base,policy,4,a));
 assert.equal(resolve(base,policy,1).amounts.excess,0);
});
for(const [label,line,expected] of [
 ['adverse','Rule ban: Studio must not consume round.','CONFLICT'],
 ['replacement','Rule ban: Studio must not consume round replaces c.','RULE'],
 ['no predecessor','Rule new: Studio may grant round replaces unknown.','PRIORITY'],
 ['uncertain','Dispute: incorrect use.','DISPUTE'],
 ['incomplete','Rule extra: Studio may consume round if missing.','CONDITION'],
 ['unsupported','Maybe allow more.','TERM'],
 ['overdraw','Event over: Studio consume 11 round.','BALANCE'],
 ['unauthorized','Event other: Agent grant 1 round.','RULE']
])test(label,()=>{
 const a=resolve([...base,...rows([source('extra',[line],label==='overdraw'?12:8)])],policy,1);
 assert.equal(a.reason,expected);assert.ok(!a.amounts&&!a.ledger);
});
test('integer credits, refund request and partial reversal',()=>{
 const p={...policy,unit:'minor',currency:'USD'};
 const a=resolve(rows([
  source('terms',['Rule a: Shop may grant USD-minor.','Rule b: Shop may consume USD-minor.','Rule c: Shop may reverse USD-minor.','Event g: Shop grant 1000 USD-minor.'],1),
  source('use',['Event x: Shop consume 650 USD-minor.'],2),
  source('reverse',['Event y: Shop reverse 150 USD-minor against x.','Refund request: pay USD 5'],3)
 ]),p,550);
 assert.equal(a.amounts.available,500);assert.equal(a.amounts.excess,50);
});
