import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs';
import {cases,packet} from '../annotation/schema.mjs';
import {dataset} from '../evaluation/dataset.mjs';
import {freeze,load,infer,neutral,digest} from '../pipeline/local.mjs';
import {searchQuery,reason} from '../reasoning/decision.mjs';
import {challenges} from '../challenge/audit.mjs';
import {score,summarize} from '../challenge/score.mjs';
import {verify,hash,rate,check,warning} from '../challenge/check.mjs';
import {fresh} from './fixtures.mjs';
import {link,account} from './links.mjs';

const read=path=>JSON.parse(readFileSync(path));
const saved=read('docs/research-v2/GOAL-12-SIMULATED.json');
const hits=ids=>ids.map(id=>({id}));
const total=(rows,fn)=>rows.reduce((n,r)=>n+fn(r),0);
function diagnostics(inputs,runs){
  const rows=runs.map(({graph},i)=>{
    const {id,edges,ref}=inputs[i];
    const keys=ref.citations.map(c=>c.id);
    const edgeHits=edges?.filter(([from,to])=>graph.edges.some(e=>e.from===from&&e.to===to)).length;
    const measure=list=>keys.filter(k=>list.includes(k)).length;
    return {id,expected:keys.length,before:measure(graph.original),after:measure(graph.expanded),
      irrelevantAdded:graph.expanded.filter(k=>!graph.original.includes(k)&&!keys.includes(k)).length,
      links:graph.edges.length,expectedLinks:edges?.length,edgeHits,read:graph.read,graph};
  });
  const sum=k=>total(rows,r=>r[k]);
  const required=rows.filter(r=>r.expectedLinks);
  return {recordsRead:sum('read'),expected:sum('expected'),before:sum('before'),after:sum('after'),
    recallBefore:rate(sum('before'),sum('expected')),recallAfter:rate(sum('after'),sum('expected')),
    irrelevantAdded:sum('irrelevantAdded'),linkMetrics:required.length?{
      expected:sum('expectedLinks'),emitted:sum('links'),tp:sum('edgeHits'),falseLinks:sum('links')-sum('edgeHits'),
      precision:rate(sum('edgeHits'),sum('links')),recall:rate(sum('edgeHits'),sum('expectedLinks')),
      chainViews:required.length,allBefore:required.filter(r=>r.before===r.expected).length,
      allAfter:required.filter(r=>r.after===r.expected&&r.edgeHits===r.expectedLinks).length}:null,rows};
}
function report(inputs,runs){
  const arms={};
  for(const code of Object.keys(runs[0].outputs)){
    const rows=runs.map(({outputs,input},i)=>{
      const {id,family,p,ref}=inputs[i],{out,ids}=outputs[code];
      const row=score({id,input,arms:{[code]:out},second:hits(ids)},p,ref,code);
      const prior=arms.A11?.rows[i];
      const harm=x=>x?.excess!=null&&ref.excess!=null?Math.max(0,x.excess-ref.excess):null;
      return {...row,family,next:out.next??'Manual review',question:out.question??null,
        rationale:out.rationale??null,arithmetic:out.arithmetic??out.account?.arithmetic??null,
        observedDeficit:out.deficit??out.account?.deficit??null,trace:out.trace??null,
        newWrongful:Math.max(0,(harm(row.pred)??0)-(harm(prior?.pred??(code==='A11'?row.pred:null))??0))};
    });
    const families={};
    for(const name of new Set(rows.map(x=>x.family))){
      const pair=rows.filter(x=>x.family===name),m=summarize(pair);
      const base=arms.A11?.families[name]??m;
      const pairs=[];
      for(let j=0;j<pair.length;j+=2){
        const a=pair[j],b=pair[j+1];
        const expected=r=>r.ref.label==='REFUSE'?r.status==='abstained':r.correct&&r.pred.covered===r.ref.covered;
        const state=x=>JSON.stringify([x?.label,x?.covered,x?.excess]);
        pairs.push({ids:[a.id,b.id],changed:state(a.ref)!==state(b.ref),observedChange:state(a.pred)!==state(b.pred),
          bothExpected:expected(a)&&expected(b),direction:[a,b].map(r=>[r.ref.label,r.pred?.label??'REFUSE'])});
      }
      families[name]={...m,pairs,deltaVsA11:{accepted:m.accepted-base.accepted,correct:m.correct-base.correct,signed:m.signed.hits-base.signed.hits}};
    }
    const ids=fn=>rows.filter((r,i)=>fn(r,arms.A11?.rows[i]??r)).map(r=>r.id);
    const m=summarize(rows);
    arms[code]={...m,uncertain:m.accepted-m.definitive,refusals:rows.length-m.accepted,
      invalid:0,missing:0,expectedRefusals:ids(r=>r.ref.label==='REFUSE'),
      honored:ids(r=>r.ref.label==='REFUSE'&&!r.pred),lost:ids((r,b)=>b.correct&&!r.correct),
      gained:ids((r,b)=>!b.correct&&r.correct),averted:ids((r,b)=>b.pred&&!b.correct&&!r.pred),
      families,rows};
  }
  return {diagnostics:diagnostics(inputs,runs),arms};
}

export async function run(goal,extra=()=>({})){
  const manifests=['research/challenge/FREEZE','research/challenge/EXPERIMENT','research/linked/FROZEN','research/linked/G13'];
  if(goal===14)manifests.push('research/linked/G14');
  verify(manifests);
  assert.deepEqual(fresh,read('research/linked/inventory.json'));
  const cohorts={legacy:cases.map(({id,family})=>({id,family,p:neutral(packet(id,'B'))})),challenge:challenges,fresh};
  const results={},start=performance.now(),model=await load(),timing={node:process.version,platform:process.platform,loadMs:performance.now()-start,rows:[]};
  try{
    for(const [name,inputs] of Object.entries(cohorts)){
      results[name]=[];
      for(const {id,p,input:frozen} of inputs){
        const prior=saved[name]?.packets.find(x=>x.id===id);
        const input=prior?.input??frozen;
        check(p,input,[]);
        const t=performance.now(),first=await infer(p,model),expanded=await infer(p,model,searchQuery(p));
        if(prior){
          assert.deepEqual(first.rankings.rrf,prior.first);
          assert.deepEqual(expanded.rankings.rrf,prior.second);
        }
        const ranked=expanded.rankings.rrf;
        const begin=performance.now(),graph=link(p,ranked,input),end=performance.now();
        const orig=graph.original,more=graph.expanded;
        const base=reason(p,ranked),linked=reason(p,hits(more));
        const both=account(p,graph,more,linked);
        const outputs={A11:{out:base,ids:orig},links:{out:linked,ids:more},
          events:{out:account(p,graph,orig,base),ids:orig},both:{out:both,ids:more},
          ...extra(p,base,both,graph,ranked)};
        timing.rows.push({id,searchMs:begin-t,linkMs:end-begin,reasonMs:performance.now()-end});
        assert.equal(input,hash(p));
        results[name].push({outputs,graph,input});
      }
    }
  }finally{await model.release()}
  const refs=dataset('SIMULATED');
  for(const x of cohorts.legacy)x.ref=refs.find(r=>r.id===x.id).ref;
  const data={warning,goal,freeze,interval:null,cost:null,independent:0,
    sources:Object.fromEntries(manifests.map(f=>[f,digest(readFileSync(f))]))};
  for(const [name,inputs] of Object.entries(cohorts)){
    const r=report(inputs,results[name]);
    for(const key of ['A11','complete','selective']){
      if(!r.arms[key]||!saved[name])continue;
      const old=saved[name].scores[key];
      assert.deepEqual(summarize(r.arms[key].rows),old.total);
      r.arms[key].rows.forEach((row,i)=>{
        for(const field of ['id','pred','ref','citations','status'])assert.deepEqual(row[field],old.rows[i][field]);
      });
    }
    data[name]=r;
  }
  if(goal===14){
    const earlier=read('docs/research-v2/GOAL-13-SIMULATED.json');
    for(const name of Object.keys(cohorts)){
      assert.equal(hash(data[name].diagnostics),hash(earlier[name].diagnostics));
      for(const [code,x] of Object.entries(earlier[name].arms))assert.equal(hash(data[name].arms[code]),hash(x));
    }
  }
  mkdirSync('outputs',{recursive:true});
  const dir=mkdtempSync('outputs/SIMULATED-goal'+goal+'-');
  for(const [file,obj] of Object.entries({report:data,timing}))writeFileSync(dir+'/'+file+'.json',JSON.stringify(obj,null,2)+'\n');
  console.log(dir);
}
if(process.argv[1]?.endsWith('/linked/run.mjs'))await run(13);
