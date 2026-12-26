import assert from 'node:assert/strict';
import {measure,summarize,trial} from '../rc3/assurance/index.mjs';
import {cases} from './challenge.mjs';
const {retrieve}=await import(process.argv[2]??'../rc3/retrieval/index.mjs');
const rows=cases();
assert.equal(new Set(rows.map(r=>r.query)).size,192);
function report(details){
 const first=details.filter(d=>d.goldCount&&d.rr===1).length;
 const complete=details.filter(d=>d.goldCount&&d.coverage===1).length;
 return {...summarize(details),first,complete};
}
function totals(details){
 const families=Object.fromEntries(Object.entries(Object.groupBy(details,d=>d.family)).map(([k,v])=>[k,report(v)]));
 return {total:report(details),families,details};
}
const dev=rows.map((row,index)=>({index,family:row.family,goldCount:row.gold.length,...trial(row,retrieve)}));
const legacy=measure(retrieve);
console.log(JSON.stringify({rc3:totals(legacy.details),challenge:totals(dev)}));
