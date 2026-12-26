import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {sha} from '../core/intake.mjs';
const paths=execFileSync('git',['ls-files','-z','--','.'],{encoding:'utf8'}).split('\0')
 .filter(f=>f&&f!=='release/manifest.json'&&!f.endsWith('.md')).sort();
const files=Object.fromEntries(paths.map(f=>[f,sha(readFileSync(f))]));
const dashboard=sha(execFileSync(process.execPath,['lab/build.mjs']));
console.log(JSON.stringify({base:'daa05c88516e2e7e07657e4e419c2ee228a8e13e',
 ingestion:'9a6ea1fcc64a7429af2d6556c9fc205511184256',assurance:'8e25764f8d0d41d0c5fb4627376125872d8eae1f',
 retrieval:'8d3574910489d2f63be463bdb4e043c74591d854',dashboard,files},null,2));
