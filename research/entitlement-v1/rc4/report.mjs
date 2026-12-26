import {readFileSync} from 'node:fs';
import {corpus,key} from '../rc3/assurance/audit.mjs';
import {cases} from './challenge.mjs';
import {retrieve as rc3} from '../rc3/retrieval/index.mjs';
import {retrieve as rc4} from './retrieve.mjs';
const data={};
for(const [name,rows] of [['rc3',corpus()],['challenge',cases()]]){
 const read=f=>JSON.parse(readFileSync(new URL(f+'.json',import.meta.url)))[name].total;
 const samples=rows.map(({query,passages,gold,family})=>{
   const hits=fn=>fn({query,passages,k:3}).map(h=>({text:passages.find(p=>key(p)===key(h)).text,correct:gold.some(g=>key(h)===key(g))}));
   return {query,family,before:hits(rc3),after:hits(rc4),expected:gold.length};
 });
 data[name]={baseline:read('baseline'),candidate:read('candidate'),samples};
}
const html=readFileSync(new URL('report.html',import.meta.url),'utf8');
process.stdout.write(html.replace('/*data*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
