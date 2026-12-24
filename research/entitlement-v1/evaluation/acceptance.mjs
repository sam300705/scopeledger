// Execute the frozen independent harness without modifying its pinned results.
import assert from 'node:assert/strict';
import {run} from '../reference-evaluation/index.mjs';
import {resolve} from '../integration/resolve.mjs';
import {timeline} from '../reference-balance/visualization.mjs';
import {fixture,scenario} from './fixture.mjs';

const report=run(resolve);
const {results,properties}=report;
const probes=results.filter(c=>c.kind==='exploratory' && c.errors.length);
const summary={
  seed:report.seed, counts:report.counts, normative:report.normative,
  anchors:results.filter(c=>c.kind==='anchor' && !c.errors.length).length,
  properties,
  exploratoryDifferences:probes.map(({id,expected,observed,reason})=>({id,expected,observed,reason})),
  unsupported:results.filter(c=>c.kind==='unsupported').map(c=>c.id),
};
console.log(JSON.stringify(summary,null,2));
assert.deepEqual(report.counts,{normative:181,anchor:3,exploratory:8,unsupported:3});
assert.deepEqual(report.normative,{passed:181});
assert.equal(summary.anchors,3);
assert.equal(Object.keys(properties).length,8);
for(const stats of Object.values(properties))
  assert.deepEqual(stats,{total:640,failed:[],invalidBase:0});
assert.deepEqual(probes.map(c=>c.id).sort(),
  ['access-event','access-notice','access-power','access-source','evidence-repeated']);
for(const c of probes){
  assert.equal(c.observed,c.id==='evidence-repeated'?'clarify':'unavailable');
  assert.equal(c.actual,null);
}
for(const p of [fixture(),scenario('absent'),scenario('barred')]){
  const result=resolve({allowed:true,scope:p.scope},()=>p);
  const graph=timeline(p.events,{...p,review:{...p.review,scope:p.scope,permitted:result.outcome==='review'}});
  if(result.outcome!=='review') assert.deepEqual(graph,{status:'blocked'});
  else {
    assert.equal(graph.status,'reconciled');
    assert.equal(graph.amounts.available,result.amounts.available);
    for(const [i,step] of result.steps.entries())
      for(const key of Object.keys(step)) assert.equal(graph.points[i][key],step[key]);
  }
}
