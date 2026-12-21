import {lstatSync,mkdtempSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {cases,packet} from '../annotation/schema.mjs';
import {directory,read,save,hash} from '../annotation/store.mjs';
import {armRegistry,datasetVersion,simulatedInput,sourceHashes,auditPrivate} from './dataset.mjs';
import {evaluate} from './evaluate.mjs';
import {dashboard} from './dashboard.mjs';

export function returns(root){
  assert(lstatSync(root).isDirectory());
  assert(readdirSync(root).every(name=>Object.hasOwn(armRegistry,name)),'Unexpected workflow');
  const arms=Object.entries(armRegistry).map(([code,{slot,version}])=>{
    const dir=join(root,code),outputs=[];
    if(lstatSync(dir,{throwIfNoEntry:false})){
      assert(lstatSync(dir).isDirectory());
      for(const file of readdirSync(dir).sort()){
        const item=cases.find(c=>c.id+'.json'===file);
        assert(item,'Unexpected return');
        const original=read(join(dir,file));
        let response;
        try{response=JSON.parse(original)}catch{response=null}
        outputs.push({assignment:packet(item.id,slot),response});
      }
    }
    return {code,version,outputs};
  });
  return {mode:'REHEARSAL',version:datasetVersion,arms};
}

const json=value=>JSON.stringify(value,null,2)+'\n';
const pct=r=>r.percent===null?'unavailable':r.percent.toFixed(2)+'%';
function markdown(r){
  const lines=['# '+r.warning,'',r.dataset.provenance+'. Two linked training families, zero independent study families.',
    '',r.matched+' of '+r.dataset.decisions+' decisions matched. Arm summaries precede matching. All differences use the valid intersection.',
    '','|Workflow|Accuracy|Macro F1|Missing|Invalid|Both variants correct|Fabricated citations|Unauthorized|',
    '|---|---|---|---|---|---|---|---|'];
  const units=[];
  for(const [name,arm] of Object.entries(r.arms)){
    const c=arm.classification;
    lines.push([name,pct(c.accuracy),c.macroF1?.toFixed(2)??'unavailable',c.missing.count,c.invalid.count,
      pct(arm.pairs.bothCorrect),arm.evidence.fabricated,arm.evidence.unauthorized].join(' | '));
    for(const [unit,m] of Object.entries(arm.units)){
      units.push([name,unit,pct(m.numericCoverage),pct(m.exactAnswered),pct(m.wrongfulUnitsAnswered),
        pct(m.missedUnitsAnswered),m.deferredExcess,m.unsupportedSplits.count].join(' | '));
    }
  }
  return [...lines,'','|Arm|Unit|Coverage|Exact answered|Wrongful / covered answered|Missed / excess answered|Deferred excess|Unsupported splits|',
    '|---|---|---|---|---|---|---|---|',...units,'','## '+r.decision,'',
    'Extra units require manual review. No billing, commercial validation or deployment approval follows.',
    'Two public families cannot support inference. Reported intervals illustrate resampling only.',
    'Consult the dashboard and report.json for denominators, uncertainty and family sensitivity.',''].join('\n');
}
function cell(value){
  const s=String(value??'');
  const protect=typeof value==='string'&&/^\s*[=+@-]/.test(s);
  return '"'+(protect?"'":"")+s.replaceAll('"','""')+'"';
}
export function csv(rows,warning){
  const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  return [['notice',...keys],...rows.map(r=>[warning,...keys.map(k=>r[k])])]
    .map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
function revision(){
  try{
    const pinned=new URL('../../SOURCE-COMMIT',import.meta.url);
    if(lstatSync(pinned,{throwIfNoEntry:false}))return readFileSync(pinned,'utf8').trim();
    return execFileSync('git',['rev-parse','HEAD'],{cwd:new URL('.',import.meta.url),stdio:'pipe',encoding:'utf8'}).trim()}
  catch{return null}
}
export function writeReport(root,input,config={},referenceRoot){
  const {report,decisions,referenceHash}=evaluate(input,config,referenceRoot);
  directory(root);
  const dir=mkdtempSync(join(root,input.mode+'-'));
  const families=report.comparison.byFamily.flatMap(({family,n,A0,A1,difference})=>
    Object.keys(difference).map(metric=>({family,n,metric,baseline:A0[metric],challenger:A1[metric],difference:difference[metric]})));
  const artifacts={'report.json':json(report),'summary.md':markdown(report),'dashboard.html':dashboard(report),
    'decisions.csv':csv(decisions,report.warning),'families.csv':csv(families,report.warning)};
  const checksums={};
  for(const [name,text] of Object.entries(artifacts)){
    save(join(dir,name),text);
    checksums[name]=hash(text);
  }
  const files=['tool','evaluate','dataset','dashboard','statistics','metrics','evidence','sheet',
    '../annotation/schema','../annotation/store','../annotation/simulation','../annotation/agreement',
    '../benchmark-v2/design','../reviewer/agreement'];
  const codeHashes=Object.fromEntries(files.map(name=>[name,hash(readFileSync(new URL(name+'.mjs',import.meta.url)))]));
  for(const path of ['sheet.py','../baseline/sheets.py'])
    codeHashes[path]=hash(readFileSync(new URL(path,import.meta.url)));
  const manifest={warning:report.warning,mode:input.mode,commit:revision(),node:process.version,
    scorer:'paired-v1',datasetVersion,schema:packet('p1','A').schema,sourceHashes,codeHashes,
    statistics:report.comparison.version,thresholds:report.comparison.thresholds,
    hourlyINR:report.comparison.operations.A0.hypothetical.map(o=>o.hourlyINR),
    arms:input.arms.map(({code,version})=>({code,version})),config,seed:report.comparison.seed,
    replicates:report.comparison.replicates,referenceVersion:referenceHash,inputHash:hash(json(input)),checksums};
  save(join(dir,'manifest.json'),json(manifest));
  return dir;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [command,...args]=process.argv.slice(2);
  const load=file=>JSON.parse(read(file));
  try{
    const root='outputs/evaluation';
    if(command==='simulate'&&args.length<=1)console.log(writeReport(root,simulatedInput(),args.length?load(args[0]):{}));
    else if(command==='rehearse'&&[2,3].includes(args.length))
      console.log(writeReport(root,returns(args[0]),args[2]?load(args[2]):{},args[1]));
    else if(command==='audit'&&args.length===2)console.log(auditPrivate(load(args[0]),load(args[1])));
    else throw Error();
  }catch{
    console.error('Rejected. Check paths, schema, assignments and locks. Use simulate [CONFIG], rehearse RETURNS REFERENCES [CONFIG] or audit MANIFEST EXCLUSIONS.');
    process.exitCode=1;
  }
}
