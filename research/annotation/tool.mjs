import {join} from 'node:path';
import {mkdtempSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {cases,packet} from './schema.mjs';
import {render} from './form.mjs';
import {addendum,collect,directory,locked,opinions,read,save,summary,warning} from './store.mjs';
import {simulated} from './simulation.mjs';

export function issue(root,id,slot){
  const p=packet(id,slot);
  const html=render(p,slot==='J'?opinions(root,id):null);
  directory(root);
  const file=join(root,p.id+'.html');
  save(file,html);
  return file;
}

export function rehearse(base){
  directory(base);
  const root=mkdtempSync(join(base,'SIMULATED-'));
  for(const {id} of cases){
    for(const slot of ['A','B','J']){
      issue(root,id,slot);
      collect(root,id,slot,JSON.stringify(simulated(id,slot)),true);
    }
    locked(root,id,'J');
  }
  const report={warning,finalized:cases.length,preAdjudication:summary(root)};
  const file=join(root,'agreement.json');
  save(file,JSON.stringify(report,null,2)+'\n');
  return file;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [command,id,slot,file,revision]=process.argv.slice(2);
  const root='outputs/annotation';
  try{
    switch(command){
      case 'issue':console.log(issue(root,id,slot));break;
      case 'collect':console.log(collect(root,id,slot,read(file)));break;
      case 'addendum':console.log(addendum(root,id,slot,read(file),Number(revision)));break;
      case 'verify':console.log(locked(root,id,slot).digest);break;
      case 'summary':console.log(JSON.stringify({mode:'PUBLIC REHEARSAL',agreement:summary(root)},null,2));break;
      case 'simulate':console.log(rehearse('outputs'));break;
      default:throw Error('Use issue CASE SLOT, collect CASE SLOT FILE, verify CASE SLOT, summary or simulate');
    }
  }catch(error){
    console.error(error.code==='EEXIST'?'Already issued or collected. Originals retained.':
      'Operation failed. Check case, slot, JSON schema, file path and required first passes.');
    process.exitCode=1;
  }
}
