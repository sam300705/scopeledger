import data from './results.json' with {type:'json'}
export const {results,properties}=data
export const count=(rows,key)=>Object.fromEntries(Object.entries(Object.groupBy(rows,key)).map(([k,v])=>[k,v.length]))
export const norms=results.filter(r=>r.category==='normative')
export const stats=rows=>count(rows,r=>r.severity??'pass')
export const byFamily=Object.entries(Object.groupBy(results,r=>r.family)).map(([family,v])=>({family,total:v.length,...Object.fromEntries(['normative','exploratory'].map(k=>[k,stats(v.filter(r=>r.category===k))]))}))
if(import.meta.main){
 console.log(byFamily)
 for(const [k,v] of Object.entries(Object.groupBy(results,r=>r.category))){
 console.log(k,v.length,stats(v),count(v.flatMap(r=>r.flags),x=>x),count(v.flatMap(r=>r.notes),x=>x))
 for(const r of v.filter(r=>r.severity))console.log(r.id,r.expected,r.observed,r.reason,r.flags.join('/'))
 }
 for(const [k,v] of Object.entries(properties))console.log(k,v.passed,v.invalid.length,v.failed.length,v.failed[0])
}
