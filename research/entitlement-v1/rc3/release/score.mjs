import {retrieve} from '../retrieval/index.mjs';
import {pathToFileURL} from 'node:url';
const {measure,summarize}=await import(pathToFileURL(process.argv[2]??'assurance/index.mjs'));
const {report,details}=measure(retrieve);
const families=Object.fromEntries(Object.entries(Object.groupBy(details,r=>r.family)).map(([k,v])=>[k,summarize(v)]));
console.log(JSON.stringify({report,families,details}));
if(report.invalidHits)process.exitCode=1;
