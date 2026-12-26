import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const digest = data => createHash('sha256').update(data).digest('hex');
const paths = execFileSync('git',['ls-files','-z','--','.'],{encoding:'utf8'})
  .split('\0').filter(p=>p && p!=='release/manifest.json' && !p.endsWith('.md')).sort();
const dashboard = execFileSync(process.execPath,['lab/build.mjs'],{maxBuffer:8*1024*1024});
console.log(JSON.stringify({
  algorithm:'sha256', substitutionApproved:false,
  dashboard:digest(dashboard),
  files:Object.fromEntries(paths.map(p=>[p,digest(readFileSync(p))]))
},null,2));
