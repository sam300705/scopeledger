import {readFileSync} from 'node:fs';
import {arch,platform,cpus} from 'node:os';
import {cases,packet} from '../annotation/schema.mjs';
import {armRegistry,dataset,simulatedInput,sourceHashes} from '../evaluation/dataset.mjs';
import {evaluate} from '../evaluation/evaluate.mjs';
import {digest,freeze,load,infer,neutral,quality,response} from './local.mjs';

export async function run(transform=p=>p.action){
  const files=['features/retrieval/model.ts','features/retrieval/rank.ts','features/analysis/domain.ts',
    'bench/fixture.ts','research/pipeline/local.mjs','research/pipeline/run.mjs','research/evaluation/evaluate.mjs',
    'research/annotation/schema.mjs','research/annotation/simulation.mjs','pnpm-lock.yaml'];
  const manifest={freeze,sourceHashes,node:process.version,arch:arch(),platform:platform(),cpu:cpus()[0].model,
    hashes:Object.fromEntries(files.map(file=>[file,digest(readFileSync(file))]))};
  const model=await load();
  const rows=[],outputs=[];
  try{
    for(const {id} of cases){
      const assignment=packet(id,'B');
      const p=neutral(assignment);
      const result=await infer(p,model,transform(p));
      rows.push({id,input:digest(JSON.stringify(p)),...result});
      outputs.push({assignment,response:response(assignment,result)});
    }
  }finally{await model.release()}
  // References and the scripted comparator enter only after local inference has finished.
  const refs=dataset('SIMULATED');
  for(const row of rows){
    const {ref,family}=refs.find(c=>c.id===row.id);
    row.family=family;
    row.rawCorrect=row.raw===ref.label;
    const ids=ref.citations.map(c=>c.id);
    row.quality=Object.fromEntries(Object.entries(row.rankings).map(([arm,hits])=>
      [arm,freeze.k.map(k=>quality(hits,ids,k))]));
    row.citationQuality=quality(row.citations,ids,row.citations.length);
  }
  const input=simulatedInput();
  const A3={slot:'B',version:freeze.version,allowAbstention:true};
  input.arms[1]={code:'A3',version:A3.version,outputs};
  const {report,decisions,referenceHash}=evaluate(input,{},undefined,{...armRegistry,A3});
  return {manifest,referenceHash,warning:report.warning,rows,report,decisions};
}
if(process.argv[1]?.endsWith('/pipeline/run.mjs'))console.log(JSON.stringify(await run(),null,2));
