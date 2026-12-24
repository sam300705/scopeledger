import {mkdtempSync,readFileSync,writeFileSync,rmSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const mutations=[
 ['authority/capacity','remaining<0n','remaining<=0n'],
 ['authority/capacity','remaining-=','remaining+='],
 ['authority/v2','next.issuer===\'ROOT\'','true'],
 ['authority/v2','Math.abs(e.units)>=c.threshold','Math.abs(e.units)>c.threshold'],
 ['authority/v2','active.filter(c=>c.kind===\'survival\')','[]'],
 ['orchestration/joint','<q.minimum','<=q.minimum'],
 ['orchestration/joint','s.party===q.signingParty','true'],
 ['orchestration/joint','e.effectiveAt<t.untilExclusive','true']
];
const dir=mkdtempSync(join(tmpdir(),'sl-mutation-'));
try{
  for(const name of ['authority','integration','balance','evaluation'])
    cpSync('../'+name,join(dir,name),{recursive:true});
  const root=join(dir,'rc2');
  for(const name of ['authority','orchestration','benchmarks'])
    cpSync(name,join(root,name),{recursive:true});
  function suite(){
    return spawnSync(process.execPath,['--test','--test-reporter=tap','authority/rules.test.mjs'],{cwd:root,encoding:'utf8'});
  }
  assert.equal(suite().status,0);
  for(const [file,from,to] of mutations){
    const path=join(root,file+'.mjs'), text=readFileSync(path,'utf8');
    assert.equal(text.split(from).length,2);
    writeFileSync(path,text.replace(from,to));
    const r=suite();
    assert.ok(r.status===1 && r.stdout.includes('ERR_ASSERTION'),file+' '+from);
    writeFileSync(path,text);
  }
  console.log(mutations.length,'of',mutations.length,'mutations detected');
}finally{rmSync(dir,{recursive:true,force:true});}
