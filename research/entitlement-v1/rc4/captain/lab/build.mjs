import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {originals,early,late} from '../fixtures.mjs';
import {workspace} from '../workspace.mjs';

import {explain} from '../rank.mjs';
import frozen from '../release/independent.json' with {type:'json'};
import diagnostic from '../release/diagnostic.json' with {type:'json'};
const dir=process.env.ASSURANCE_ROOT?pathToFileURL(process.env.ASSURANCE_ROOT+'/'):new URL('../../assurance/',import.meta.url);
const {corpus}=await import(new URL('audit.mjs',dir));
const data={};
const key=p=>JSON.stringify([p.id,p.revision,p.startByte,p.endByte]);
const runs=[...Object.values(frozen.runs),diagnostic];
data.metrics=runs.map(r=>r.report);
data.rows=corpus().map(({query,family,industry,gold,passages,sources},i)=>{
 const index=p=>passages.findIndex(h=>key(p)===key(h));
 const hits=runs.map(r=>r.details[i].hits.map(index));
 const reasons=explain({query,k:3,passages}).map(r=>r.reasons);
 return {query,family,industry,hits,reasons,gold:gold.map(index),passages,sources};
});
const scope={tenant:'studio',project:'proofs',contract:'prints'};
const w=workspace(':memory:',scope,()=>({scope,user:'reviewer',epoch:1,roles:['read','edit','export'],allowed:true}));
try{
 const records=originals();
 records.forEach((r,i)=>w.append(r,'key'+i,i));
 data.snapshots=[early,late].map(K=>({K,review:w.inspect(late,K),bundle:w.export(late,K)}));
 data.documents=w.evidence(late,late).analyses.map(a=>a.blocks);
}finally{w.close();}
const file=f=>readFileSync(new URL(f,import.meta.url),'utf8');
process.stdout.write(file('shell.html').replace('/*script*/',()=> 'const report='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+file('client.js')));
