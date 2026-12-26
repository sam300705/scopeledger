import {pathToFileURL} from 'node:url';
import {retrieve as rc3} from '../../../rc3/retrieval/index.mjs';
import {retrieve as frozen} from '../../retrieve.mjs';
import {retrieve as successor} from '../rank.mjs';
const dir=process.env.ASSURANCE_ROOT?pathToFileURL(process.env.ASSURANCE_ROOT+'/'):new URL('../../assurance/',import.meta.url);
const {detailed}=await import(new URL('index.mjs',dir));
const {compare}=await import(new URL('compare.mjs',dir));
const runs={};
for(const [name,fn] of Object.entries({rc3,frozen,successor})){
 let isolated=true;
 runs[name]=detailed(input=>{
   isolated&&=Object.keys(input).sort().join(',')==='k,passages,query'&&input.passages.every(p=>
     Object.keys(p).sort().join(',')==='endByte,id,revision,startByte,text');
   return fn(input);
 });
 runs[name].isolated=isolated;
}
const against=base=>compare(base,runs.successor,base.isolated&&runs.successor.isolated);
console.log(JSON.stringify({runs,againstRC3:against(runs.rc3),againstFrozen:against(runs.frozen)}));
