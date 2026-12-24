// Emit only public fixture fingerprints, never source text.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {hash,canonical} from '../integration/intake.mjs';
import {evaluate} from '../integration/api.mjs';
import {scenario} from './fixture.mjs';
const cases={};
for(const name of ['verified','absent','late','conflict','barred']){
  const p=scenario(name);
  const {audit}=evaluate({allowed:true,scope:p.scope},()=>p);
  cases[name]=audit;
}
const file=name=>hash(readFileSync(name,'utf8'));
const report={
  contractCommit:'c62d3d5b7a8430963e517517c70edaf5ac5bc244',
  contracts:['contracts/index.d.ts','contracts/README.md','v2/index.d.ts'].map(file),
  cases, dashboard:hash(execFileSync(process.execPath,['dashboard/build.mjs'],{encoding:'utf8'}))
};
console.log(JSON.stringify({...report,manifestDigest:hash(canonical(report))},null,2));
