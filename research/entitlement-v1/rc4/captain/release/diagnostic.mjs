import {pathToFileURL} from 'node:url';
import {retrieve} from '../explore.mjs';
const dir=process.env.ASSURANCE_ROOT?pathToFileURL(process.env.ASSURANCE_ROOT+'/'):new URL('../../assurance/',import.meta.url);
const {detailed}=await import(new URL('index.mjs',dir));
console.log(JSON.stringify({postExposure:true,...detailed(retrieve)}));
