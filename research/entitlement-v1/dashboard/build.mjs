import {readFileSync} from 'node:fs';
import {evaluate, compare} from '../integration/api.mjs';
import {intake,hash} from '../integration/intake.mjs';
import {march,scenario} from '../evaluation/fixture.mjs';

const read = name => readFileSync(new URL(name,import.meta.url),'utf8');
const data = {};
const snapshots = new Map();
for (const name of ['verified','delegated','absent','conflict','barred','rechecked']) {
  const p = scenario(['absent','rechecked'].includes(name)?'late':name);
  if (name==='rechecked') p.review.K=p.K=march(21);
  if (name==='delegated'){
    const m=p.mandates.find(m=>m.action==='release');
    const s=p.sources.find(s=>s.id===m.id);
    const text='M may release and delegate up to 8 rounds';
    s.text=text; s.sha256=hash(text);
    Object.assign(m.proof[0],{quote:text,endByte:text.length});
    m.actor='M'; m.mayDelegate=true;
    const child='M delegates release of up to 2 rounds to R';
    p.sources.push({...s,id:'delegation',text:child,sha256:hash(child)});
    p.mandates.push({...m,id:'delegation',parent:m.id,issuer:'M',actor:'R',maxPerAct:2,mayDelegate:false,
      proof:[{...m.proof[0],sourceId:'delegation',quote:child,endByte:child.length}]});
  }
  const access={scope:p.scope,allowed:true};
  const {decision:result}=evaluate(access,()=>p);
  if (!result?.visibleDigest) throw Error('Unable to render public scenario');
  const visible=intake(p,p.scope);
  snapshots.set(name,p);
  data[name]={result,request:p.demand,events:p.events.map(e=>({
    id:e.id,action:e.action,at:e.effectiveAt,target:e.target,actor:e.actor,
    links:visible.mandates.filter(m=>m.action===e.action).sort((a,b)=>Number(!!a.parent)-Number(!!b.parent)).map(m=>({
      actor:m.actor,issuer:m.issuer,effect:m.effect,source:m.proof[0].sourceId
    }))
  }))};
}
const comparison=compare({allowed:true,scope:snapshots.get('absent').scope},
  ()=>snapshots.get('absent'),()=>snapshots.get('rechecked'));
const script='const changes='+JSON.stringify(comparison.changed)+'; const cases='+
  JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+read('view.js');
process.stdout.write(read('page.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*SCRIPT*/',()=>script));
