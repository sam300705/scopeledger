// Public B1/CONTRACT-DRAFT.md development pair. No hidden material.
import { hash } from '../integration/intake.mjs';
export const march = day => new Date(Date.UTC(2026,2,day,9)).toISOString();
export function fixture() {
  const start = '2026-03-01T00:00:00.000Z', endExclusive = '2026-04-01T00:00:00.000Z';
  const scope = {tenant:'t',client:'c',project:'p',contract:'demo',revision:'r1',
    obligation:'brochure',service:'editing',unit:'revision-round',currency:null,start,endExclusive};
  const T = '2026-03-20T12:00:00.000Z', K = T;
  const sources = [], mandates = [], events = [];
  function source(id,text,at=start) {
    sources.push({id,scope,revision:'r1',text,sha256:hash(text),effectiveAt:at,recordedAt:at});
    return {sourceId:id,revision:'r1',startByte:0,endByte:Buffer.byteLength(text),quote:text};
  }
  const review = {complete:true,T,K,recordedAt:K,rule:source('q','one batch one round'),
    precedence:source('w','r1 controls'), inventory:source('z','complete')};
  const rows = [
    ['g','grant',8,'grant 8'], ['h','reserve',5,'hold 5'], ['a','release',2,'release 2 h','h'],
    ['b','release',1,'release 1 h','h'], ['x','convert',2,'convert 2 h','h'],
    ['d','consume',3,'consume 3'], ['r','reverse',1,'reverse 1 d','d']
  ];
  for (const [i,[id,action,units,text,target=null]] of rows.entries()) {
    const at = march(i+1);
    events.push({id,key:id,scope,actor:'R',action,verified:true,units,target,sequence:i,
      coSigners:[],effectiveAt:at,recordedAt:at,evidence:[source(id,text,at)]});
    if (!mandates.some(m => m.action === action)) {
      const mid = 'm-'+action;
      mandates.push({id:mid,scope,actor:'R',action,effect:'allow',controlling:false,issuer:'ROOT',
        parent:null,mayDelegate:false,verified:true,maxPerAct:8,target:null,coSigners:[],
        effectiveAt:start,recordedAt:start,untilExclusive:endExclusive,proof:[source(mid,'allow R '+action)]});
    }
  }
  return {version:1,policy:'synthetic-v1',scope,T,K,demand:6,sources,events,mandates,withdrawals:[],review};
}
export function scenario(kind) {
  const p = fixture();
  const m = p.mandates.find(row => row.action === 'release');
  const s = p.sources.find(row => row.id === m.id);
  if (kind === 'late') s.recordedAt = m.recordedAt = march(21);
  if (kind === 'absent') {
    p.sources = p.sources.filter(row => row !== s);
    p.mandates = p.mandates.filter(row => row !== m);
  }
  if (kind === 'barred' || kind === 'conflict') {
    const text = 'prohibit R release';
    p.sources.push({...s,id:'ban',text,sha256:hash(text)});
    p.mandates.push({...m,id:'ban',effect:'deny',controlling:kind==='barred',
      proof:[{sourceId:'ban',revision:'r1',startByte:0,endByte:text.length,quote:text}]});
  }
  return p;
}
