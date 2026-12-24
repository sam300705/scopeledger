// Isolated copies under the owned directory. Never edit working sources.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('.',import.meta.url));
const files=['index','admission','shape','stream','history','fixtures','vectors','project.test','adapters.test'];
const changes=[
  ['double reserve','index','a-=q; h+=q','a-=2n*q; h+=2n*q'],
  ['duplicate grant','admission','      continue;', "      if(e.action==='grant') events.push(e); continue;"],
  ['release grants capacity','index','h-=q; a+=q','g+=q; a+=q'],
  ['held not reduced','index','h-=q; c+=q','c+=q'],
  ['consumption omitted','index','a-=q; c+=q','a-=q'],
  ['over-release','index','q>residual',"(action!=='release' && q>residual)"],
  ['over-reversal','index','q>residual',"(action!=='reverse' && q>residual)"],
  ['negative amendment ignored','index','g+=q; a+=q','if(q>0n){g+=q; a+=q;}'],
  ['unsafe number','shape','Number.isSafeInteger','Number.isInteger'],
  ['stale writer','stream','expected!==state.events.length','false'],
  ['future record','history','e.recordedAt>K','false']
];
function run(change) {
  const dir=mkdtempSync(join(root,'.mut-'));
  try {
    for(const name of files){
      const file=name+'.mjs';
      let source=readFileSync(join(root,file),'utf8');
      if(change && name===change[1]){
        assert.equal(source.split(change[2]).length,2);
        source=source.replace(change[2],change[3]);
      }
      writeFileSync(join(dir,file),source);
    }
    const result=spawnSync(process.execPath,['--test','--test-reporter=tap','project.test.mjs','adapters.test.mjs'],
      {cwd:dir,encoding:'utf8',timeout:30000});
    assert.match(result.stdout,/# tests 36\b/);
    if(result.status===0) return false;
    assert.equal(result.status,1);
    assert.match(result.stdout,/ERR_ASSERTION/);
    return true;
  } finally { rmSync(dir,{recursive:true}); }
}
assert.equal(run(null),false);
const survivors=[];
for(const change of changes){
  const killed=run(change);
  if(!killed) survivors.push(change[0]);
  console.log(change[0],killed?'detected':'survived');
}
assert.deepEqual(survivors,[]);
