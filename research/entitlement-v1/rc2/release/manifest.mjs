import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {catalog,build} from '../benchmarks/public.mjs';
import {session} from '../api/index.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const paths=readdirSync('.',{recursive:true}).filter(f=>statSync(f).isFile() &&
  !f.endsWith('.md') && f!=='release/manifest.json' && !f.includes('__pycache__')).sort();
const cases=catalog.map(([id])=>{
  const x=build(id);
  const scope=(x.base??x).packet.scope;
  const d=session(()=>({scope,allowed:true,epoch:1}),()=>x).request('evaluate');
  return {id,outcome:d.outcome,digest:sha(JSON.stringify(d))};
});
console.log(JSON.stringify({base:'430b9d32007844572cfa287bf565610125328b5e',
  dashboard:sha(execFileSync(process.execPath,['dashboard/build.mjs'])),cases,
  files:Object.fromEntries(paths.map(path=>[path,sha(readFileSync(path))]))},null,2));
