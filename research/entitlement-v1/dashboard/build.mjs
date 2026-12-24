import { readFileSync } from 'node:fs';
import { resolve } from '../integration/resolve.mjs';
import { march, scenario } from '../evaluation/fixture.mjs';

const read = name => readFileSync(new URL(name,import.meta.url),'utf8');
const data = {};
for (const name of ['verified','absent','conflict','barred','rechecked']) {
  const p = scenario(name === 'rechecked' ? 'late' : name);
  if (name === 'rechecked') p.review.K = p.K = march(21);
  const result = resolve({scope:p.scope,allowed:true},()=>p);
  if (result.outcome === 'unavailable') throw Error('Unable to render public scenario');
  data[name] = {result,request:p.demand,events:p.events.map(e=>({
    id:e.id,action:e.action,at:e.effectiveAt,target:e.target
  }))};
}
process.stdout.write(read('page.html').replace('/*STYLE*/',()=>read('style.css'))
  .replace('/*SCRIPT*/',()=> 'const cases = '+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+read('view.js')));
