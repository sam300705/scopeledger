import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {sha} from '../../../rc3/core/intake.mjs';
const files=execFileSync('git',['ls-files','-z','--','.'],{encoding:'utf8'}).split('\0')
 .filter(f=>f&&f!=='release/manifest.json'&&!f.endsWith('.md')).sort();
console.log(JSON.stringify({
 base:'0d3195726a860308987b5972bfe428d544df398b',
 successor:'e9acd4b72cca5bf1d82b052ba467726c15ffa75b',
 document:'3a04dde3ab34320bcf4e69ceb8dfd2071a84d272',
 assurance:'5321c8658f679c1f7a3ad60a1f6cb259e5cdb223',
 acceptedForReplacement:false,
 dashboard:sha(execFileSync(process.execPath,['lab/build.mjs'],{maxBuffer:16777216})),
 files:Object.fromEntries(files.map(f=>[f,sha(readFileSync(f))]))
},null,2));
