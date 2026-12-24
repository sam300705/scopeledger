import {fixture,scenario,march} from '../../evaluation/fixture.mjs';
import {hash} from '../../integration/intake.mjs';
export const catalog=[
 ['baseline','Verified history'],['late','Late mandate'],['recheck','Later review'],['barred','Controlling prohibition'],
 ['conflict','Competing terms'],['priority','Explicit priority'],['cap','Aggregate cap met'],['over','Aggregate cap exceeded'],
 ['approval','Missing co-signature'],['signed','Co-signature received'],['delegated','Delegated release'],
 ['chain','Two delegation levels'],['revoked','Parent withdrawn'],['survival','Survival exception'],
 ['notice','Receipt unresolved'],['receipt','Receipt after use'],['bridge','Revision continuity'],
 ['gap','Prior revision gap'],['party','Two-party approval'],['quorum','Second signature missing'],
 ['retry','Repeated delivery'],['exhausted','Exact exhaustion'],['tie','Ambiguous sequence'],['partial','Partial correction']
];
export function build(name){
  if(!catalog.some(([k])=>k===name)) throw Error('Unknown public scenario');
  const p=scenario(name==='priority'?'conflict':name==='recheck'?'late':name);
  const {scope}=p;
  const root=p.mandates.find(m=>m.action==='release' && m.effect==='allow');
  const release=p.events[2];
  const base={version:2,packet:p,clauses:[]};
  const dates={scope,effectiveAt:scope.start,recordedAt:scope.start};
  function term(id,text,extra){
    p.sources.push({...dates,id,text,sha256:hash(text),revision:'r1'});
    return {...dates,id,verified:true,proof:[{sourceId:id,revision:'r1',startByte:0,endByte:Buffer.byteLength(text),quote:text}],...extra};
  }
  const action={actor:'R',action:'release'};
  if(name==='recheck') p.K=p.review.K=march(21);
  if(name==='priority') base.clauses.push(term('order','Release permission supersedes the prohibition.',{kind:'priority',displaced:'ban',controlling:root.id}));
  if(['cap','over'].includes(name)){
    const maximum=name==='cap'?3:2;
    base.clauses.push(term('cap','R may release at most '+maximum+' rounds in total.',{kind:'cap',maximum,...action}));
  }
  if(['approval','signed'].includes(name)){
    base.clauses.push(term('approval','S must co-sign releases of two or more rounds.',{kind:'approval',threshold:2,signer:'S',...action}));
    if(name==='signed') release.coSigners=['S'];
  }
  if(['delegated','chain','revoked','survival','notice','receipt'].includes(name)){
    const source=p.sources.find(s=>s.id===root.id);
    source.text='M may release up to eight rounds and delegate.';
    source.sha256=hash(source.text);
    Object.assign(root.proof[0],{quote:source.text,endByte:source.text.length});
    root.actor='M';root.mayDelegate=true;
    const mid=name==='chain'?'J':'R';
    const child={...root,...term('child','M delegates release of two rounds to '+mid+'.',{
      actor:mid,issuer:'M',parent:root.id,maxPerAct:2,effectiveAt:march(1),mayDelegate:mid==='J'})};
    p.mandates.push(child);
    if(mid==='J') p.mandates.push({...child,...term('leaf','J delegates release to R.',{issuer:'J',actor:'R',parent:'child',mayDelegate:false,effectiveAt:march(2)})});
    if(['revoked','survival','notice','receipt'].includes(name)){
      p.withdrawals.push(term('stop','Withdraw the authority of M.',{mandate:root.id,effectiveAt:march(2),
        notice:['notice','receipt'].includes(name)?'required':'none',receivedAt:name==='receipt'?march(5):null}));
      if(name==='survival') base.clauses.push(term('exception','Delegation to R survives withdrawal of M.',{kind:'survival',withdrawal:'stop',child:'child'}));
    }
  }
  if(['bridge','gap'].includes(name)){
    root.scope={...scope,revision:'r0'};
    if(name==='bridge') base.clauses.push(term('continuity','Carry the prior release mandate into r1.',{kind:'continuity',priorRevision:'r0',mandate:root.id}));
  }
  if(['party','quorum'].includes(name)){
    release.coSigners=name==='party'?['S','Y']:['S'];
    const principals=['R','S','Y'].map(id=>term(id,id+' represents '+(id==='R'?'studio':'buyer')+'.',{party:id==='R'?'studio':'buyer',untilExclusive:scope.endExclusive}));
    const quorums=[term('buyer','Two buyer signatures required from two rounds.',{action:'release',threshold:2,minimum:2,actorParty:'studio',signingParty:'buyer'})];
    return {version:3,base,principals,quorums};
  }
  if(name==='retry') p.events.push(structuredClone(release));
  if(name==='tie') Object.assign(p.events[1],{sequence:0,effectiveAt:march(1)});
  if(name==='exhausted'){
    const {proof,...extra}=term('last','consume 4',{effectiveAt:march(8),recordedAt:march(8)});
    p.events.push({...p.events[5],...extra,key:'last',units:4,sequence:7,evidence:proof});
  }
  if(name==='partial'){
    const e=p.events[5], n=5;
    const text='consume '+n;
    e.units=n; Object.assign(e.evidence[0],{quote:text,endByte:text.length});
    Object.assign(p.sources.find(s=>s.id==='d'),{text,sha256:hash(text)});
  }
  return base;
}
